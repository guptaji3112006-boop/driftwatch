const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

const Endpoint = require("../src/models/Endpoint");
const Usage = require("../src/models/Usage");
const DriftEvent = require("../src/models/DriftEvent");
const SchemaVersion = require("../src/models/SchemaVersion");
const EndpointBaseline = require("../src/models/EndpointBaseline");
const Release = require("../src/models/Release");
const migrate = require("../src/services/migrate");
const recordSchema = require("../src/services/recordSchema");
const { acceptAlert, rejectAlert } = require("../src/services/reviewAlert");

let mongo;
before(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  await Promise.all([Endpoint, Usage, DriftEvent, SchemaVersion, EndpointBaseline, Release].map((m) => m.init()));
});
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

const shape = (type) => ({ type: "object", properties: { id: { type } } });

async function setup() {
  const input = { projectId: new mongoose.Types.ObjectId(), environment: "production", method: "GET", path: "/a" };
  await recordSchema({ ...input, schema: shape("number") });
  await recordSchema({ ...input, schema: shape("string") });
  const alert = await DriftEvent.findOne({ projectId: input.projectId });
  return { input, alert };
}

const active = async (endpointId) => {
  const baseline = await EndpointBaseline.findOne({ endpointId });
  return SchemaVersion.findById(baseline.activeSchemaVersionId);
};

test("migration keeps the schema saved before versioning, and is repeatable", async () => {
  const projectId = new mongoose.Types.ObjectId();
  const { insertedId } = await Endpoint.collection.insertOne({
    projectId, method: "GET", path: "/old", schemaJson: JSON.stringify(shape("number")),
  });

  await migrate();
  await migrate();

  assert.strictEqual(await SchemaVersion.countDocuments({ endpointId: insertedId }), 1);
  assert.deepStrictEqual(JSON.parse((await active(insertedId)).schemaJson), shape("number"));
  const result = await recordSchema({ projectId, environment: "production", method: "GET", path: "/old", schema: shape("string") });
  assert.strictEqual(result.result, "differs from baseline");
});

test("accept and reject at the same time: only one wins", async () => {
  for (let i = 0; i < 10; i++) {
    const { alert } = await setup();
    const [accepted, rejected] = await Promise.all([
      acceptAlert(alert._id, alert.projectId),
      rejectAlert(alert._id, alert.projectId),
    ]);
    assert.strictEqual(Boolean(accepted?.version) + Boolean(rejected), 1);
    assert.strictEqual((await active(alert.endpointId)).version, rejected ? 1 : 2);
  }
});

test("a crash during accept changes nothing, and accepting again works", async (t) => {
  const { alert } = await setup();
  const broken = t.mock.method(EndpointBaseline, "updateOne", () => Promise.reject(new Error("crash")));
  await assert.rejects(acceptAlert(alert._id, alert.projectId), /crash/);
  broken.mock.restore();

  assert.strictEqual((await DriftEvent.findById(alert._id)).status, "open");
  assert.strictEqual(await SchemaVersion.countDocuments({ endpointId: alert.endpointId }), 1);
  assert.deepStrictEqual(await acceptAlert(alert._id, alert.projectId), { version: 2 });
});

test("an unused version left by an older crash is never activated", async () => {
  const { alert } = await setup();
  await SchemaVersion.create({
    projectId: alert.projectId, endpointId: alert.endpointId, version: 2,
    schemaJson: JSON.stringify(shape("boolean")), source: "accepted",
  });
  assert.deepStrictEqual(await acceptAlert(alert._id, alert.projectId), { version: 3 });
  assert.deepStrictEqual(JSON.parse((await active(alert.endpointId)).schemaJson), shape("string"));
});

test("accept a type change, revert it, and group repeated alerts", async () => {
  const { input, alert } = await setup(); // number approved, string seen once
  const send = (type) => recordSchema({ ...input, schema: shape(type) });
  const alerts = () => DriftEvent.find({ projectId: input.projectId }).sort({ createdAt: 1 });

  await send("string");
  assert.strictEqual((await alerts()).length, 1);
  assert.strictEqual((await alerts())[0].count, 2);

  await acceptAlert(alert._id, input.projectId);
  assert.strictEqual((await send("string")).result, "matches baseline");

  await send("number");
  await send("number");
  const [, reverted] = await alerts();
  const [change] = reverted.changes;
  assert.deepStrictEqual(
    [change.kind, change.severity, change.path, change.before, change.after, reverted.status, reverted.count],
    ["type_changed", "breaking", "$.id", "string", "number", "open", 2]
  );
  assert.strictEqual(await SchemaVersion.countDocuments({ endpointId: alert.endpointId }), 2);
});

test("an event interrupted by a crash is processed on retry", async () => {
  const ReceivedEvent = require("../src/models/ReceivedEvent");
  const ignoreRepeats = require("../src/middleware/ignoreRepeats");
  await ReceivedEvent.init();
  const projectId = new mongoose.Types.ObjectId();

  // Runs the middleware once and says what happened
  const deliver = () =>
    new Promise((resolve, reject) => {
      const res = {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(body) { resolve(body.result || this.statusCode); return this; },
        end() { return this; },
      };
      const run = ignoreRepeats({ projectId, body: { eventId: "e1" } }, res, () => resolve("processed"));
      run.catch(reject);
    });

  assert.strictEqual(await deliver(), "processed"); // then the server "crashes"
  assert.strictEqual(await deliver(), 503); // too soon to know, so the SDK retries
  await ReceivedEvent.updateOne({ projectId }, { claimedAt: new Date(Date.now() - 60000) });
  assert.strictEqual(await deliver(), "processed");
});

test("a declared change needs several matching responses, and a deploy signal if asked", async () => {
  const { verifyDeployment } = require("../src/services/releaseAccept");
  const run = async (confirm) => {
    const input = { projectId: new mongoose.Types.ObjectId(), environment: "production", method: "GET", path: "/a" };
    const { projectId, environment } = input;
    const change = { endpoint: "GET /a", path: "$.id", from: "number", to: "string" };
    await Release.create({ projectId, environment, name: "v2.1", changes: [change], requireDeploy: confirm });
    await recordSchema({ ...input, schema: shape("number") });
    const send = async () => (await recordSchema({ ...input, schema: shape("string"), release: "v2.1" })).result;
    return { projectId, environment, send, results: [await send(), await send(), await send()] };
  };

  const plain = await run(false);
  assert.deepStrictEqual(plain.results, ["differs from baseline", "differs from baseline", "accepted by release"]);

  const gated = await run(true);
  assert.strictEqual(gated.results[2], "differs from baseline");
  assert.deepStrictEqual(await verifyDeployment(gated.projectId, gated.environment, "v2.1"), { accepted: 1 });
  assert.strictEqual(await gated.send(), "matches baseline");
});

test("rate limit counts survive a restart and reset after the window", async () => {
  const MongoStore = require("../src/middleware/mongoStore");
  const RateLimit = require("../src/models/RateLimit");
  await RateLimit.init();
  const start = () => {
    const store = new MongoStore("login");
    store.init({ windowMs: 60000 });
    return store;
  };

  const first = start();
  await Promise.all([1, 2, 3].map(() => first.increment("1.2.3.4")));
  const restarted = start(); // a new process has no memory of the old one
  assert.strictEqual((await restarted.increment("1.2.3.4")).totalHits, 4);
  await restarted.decrement("1.2.3.4");
  assert.strictEqual((await restarted.increment("1.2.3.4")).totalHits, 4);

  await RateLimit.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
  assert.strictEqual((await restarted.increment("1.2.3.4")).totalHits, 1);
});

test("the endpoint list and reset link lookups use an index", async () => {
  const User = require("../src/models/User");
  await Promise.all([Usage.init(), User.init()]);
  const plan = async (query) => JSON.stringify((await query.explain("queryPlanner")).queryPlanner.winningPlan);

  const list = await plan(Usage.find({ projectId: new mongoose.Types.ObjectId(), environment: "production" }).sort({ lastSeen: 1 }));
  assert.ok(list.includes("IXSCAN") && !list.includes('"SORT"'), list);
  assert.ok(!(await plan(User.find({ resetHash: "x" }))).includes("COLLSCAN"));
});
