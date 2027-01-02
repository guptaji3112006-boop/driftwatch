const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

// Uses a temporary database, never your real one
process.env.JWT_SECRET = "test-secret";
process.env.RELEASE_MIN_SAMPLES = "1"; // the default of 3 is tested in integrity.test.js
process.env.REGISTER_LIMIT = "1000"; // these tests create many accounts

const app = require("../src/app");
const Endpoint = require("../src/models/Endpoint");
const DriftEvent = require("../src/models/DriftEvent");
const Usage = require("../src/models/Usage");
const SchemaVersion = require("../src/models/SchemaVersion");
const EndpointBaseline = require("../src/models/EndpointBaseline");
const User = require("../src/models/User");
const Release = require("../src/models/Release");
const ReceivedEvent = require("../src/models/ReceivedEvent");

let mongo;
let server;
let base;

before(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  await Promise.all([Endpoint, Usage, User, DriftEvent, SchemaVersion, EndpointBaseline, Release, ReceivedEvent].map((model) => model.init())); // build unique indexes
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

async function call(path, { body, token, key } = {}) {
  const res = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(key && { "x-api-key": key }),
    },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null };
}

async function newUser(email) {
  const { data } = await call("/auth/register", { body: { email, password: "password123" } });
  const project = await call("/projects", { token: data.token, body: { name: "Demo" } });
  return { token: data.token, projectId: project.data._id, key: project.data.apiKey };
}

const event = (path, type) => ({
  method: "GET",
  path,
  schema: { type: "object", properties: { price: { type } } },
});

test("rejects wrong passwords and missing tokens", async () => {
  await newUser("auth@test.com");
  const login = await call("/auth/login", { body: { email: "auth@test.com", password: "wrong-password" } });

  assert.strictEqual(login.status, 401);
  assert.strictEqual((await call("/projects")).status, 401);
});

test("rejects an invalid API key", async () => {
  const res = await call("/ingest/events", { key: "dw_wrong", body: event("/a", "number") });
  assert.strictEqual(res.status, 401);
});

test("a user cannot read another user's project", async () => {
  const owner = await newUser("owner@test.com");
  const other = await newUser("other@test.com");

  for (const route of ["/drift-events", "/endpoints"]) {
    const res = await call(`${route}?projectId=${owner.projectId}`, { token: other.token });
    assert.strictEqual(res.status, 404);
  }
});

test("simultaneous first requests create one endpoint without errors", async () => {
  const user = await newUser("first@test.com");
  const results = await Promise.all(
    Array.from({ length: 10 }, () => call("/ingest/events", { key: user.key, body: event("/first", "number") }))
  );

  // A retry that arrives mid-processing is told to try again (503)
  assert.ok(results.every((r) => r.status < 300 || r.status === 503));
  assert.strictEqual(await Endpoint.countDocuments({ projectId: user.projectId }), 1);
});

test("simultaneous identical changes create one alert", async () => {
  const user = await newUser("change@test.com");
  await call("/ingest/events", { key: user.key, body: event("/change", "number") });
  await Promise.all(
    Array.from({ length: 10 }, () => call("/ingest/events", { key: user.key, body: event("/change", "string") }))
  );

  assert.strictEqual(await DriftEvent.countDocuments({ projectId: user.projectId }), 1);
});

test("simultaneous different changes never alter the approved version", async () => {
  const user = await newUser("mixed@test.com");
  await call("/ingest/events", { key: user.key, body: event("/mixed", "number") });
  await Promise.all(
    ["string", "boolean"].map((type) => call("/ingest/events", { key: user.key, body: event("/mixed", type) }))
  );

  assert.strictEqual(await DriftEvent.countDocuments({ projectId: user.projectId }), 2);
  assert.strictEqual(await SchemaVersion.countDocuments({ projectId: user.projectId }), 1);
});

test("simultaneous calls are all counted", async () => {
  const user = await newUser("hits@test.com");
  await Promise.all(
    Array.from({ length: 20 }, () => call("/ingest/hits", { key: user.key, body: { method: "GET", path: "/hits" } }))
  );

  const usage = await Usage.findOne({ projectId: user.projectId });
  assert.strictEqual(usage.hits, 20);
});
test("rejects a malformed nested schema", async () => {
  const user = await newUser("bad@test.com");
  const bad = [
    { type: "object", properties: { a: { type: 5 } } },
    { type: "object", properties: { a: null } },
    { type: "array", items: { type: "nonsense" } },
  ];
  for (const schema of bad) {
    const res = await call("/ingest/events", { key: user.key, body: { method: "GET", path: "/bad", schema } });
    assert.strictEqual(res.status, 400);
  }
});

test("accepts schemas with empty arrays and dynamic keys", async () => {
  const user = await newUser("good@test.com");
  const { inferSchema } = require("@nonchalant/driftwatch-schema");
  const schema = inferSchema({ list: [], mixed: [1, null], users: { "a@b.co": 1 } });
  const res = await call("/ingest/events", { key: user.key, body: { method: "GET", path: "/good", schema } });
  assert.strictEqual(res.status, 201);
});

test("replacing a key stops the old one and only the owner can do it", async () => {
  const owner = await newUser("rotate@test.com");
  const other = await newUser("thief@test.com");
  const url = `/projects/${owner.projectId}/rotate-key`;

  assert.strictEqual((await call(url, { token: other.token, body: {} })).status, 404);

  const { data } = await call(url, { token: owner.token, body: {} });
  const send = (key) => call("/ingest/events", { key, body: event("/rotate", "number") });
  assert.strictEqual((await send(owner.key)).status, 401);
  assert.strictEqual((await send(data.apiKey)).status, 201);
});

test("does not allow other websites and sends security headers", async () => {
  const res = await fetch(`${base}/projects`, { headers: { origin: "https://evil.example" } });

  assert.strictEqual(res.headers.get("access-control-allow-origin"), null);
  assert.ok(res.headers.get("content-security-policy"));
});

async function setup(email, path = "/review") {
  const user = await newUser(email);
  const send = async (type) => (await call("/ingest/events", { key: user.key, body: event(path, type) })).data.result;
  const q = `?projectId=${user.projectId}`;
  const alerts = async () => (await call(`/drift-events${q}`, { token: user.token })).data;
  const review = (id, action, token = user.token) => call(`/drift-events/${id}/${action}${q}`, { token, body: {} });
  const versions = async () => (await call(`/versions${q}&method=GET&path=${path}`, { token: user.token })).data;
  return { ...user, send, alerts, review, versions };
}

test("groups repeats and keeps the approved version until accepted", async () => {
  const t = await setup("group@test.com");
  await t.send("number");
  await t.send("string");
  assert.strictEqual(await t.send("number"), "matches baseline");
  await t.send("string");

  const [alert, ...rest] = await t.alerts();
  assert.strictEqual(rest.length, 0);
  assert.strictEqual(alert.count, 2);
  assert.strictEqual(alert.status, "open");
  assert.strictEqual((await t.versions()).length, 1);
});

test("accepting creates version 2 and reverting then alerts", async () => {
  const t = await setup("accept@test.com");
  await t.send("number");
  await t.send("string");
  const [alert] = await t.alerts();

  assert.strictEqual((await t.review(alert._id, "accept")).data.version, 2);
  assert.strictEqual((await t.review(alert._id, "accept")).status, 409);
  assert.strictEqual(await t.send("string"), "matches baseline");
  assert.strictEqual(await t.send("number"), "differs from baseline");
  assert.deepStrictEqual((await t.versions()).map((v) => v.schema.properties.price.type), ["string", "number"]);
});

test("rejecting keeps version 1 and only the owner can review", async () => {
  const t = await setup("reject@test.com");
  const thief = await newUser("intruder@test.com");
  await t.send("number");
  await t.send("string");
  const [alert] = await t.alerts();

  assert.strictEqual((await t.review(alert._id, "accept", thief.token)).status, 404);
  assert.strictEqual((await t.review(alert._id, "reject")).status, 200);
  await t.send("string");

  const [after] = await t.alerts();
  assert.strictEqual(after.status, "rejected");
  assert.strictEqual(after.count, 2);
  assert.strictEqual((await t.versions()).length, 1);
});

test("accepting two alerts at once creates only one new version", async () => {
  const t = await setup("twice@test.com");
  await t.send("number");
  await t.send("string");
  await t.send("boolean");
  const [a, b] = await t.alerts();

  await Promise.all([t.review(a._id, "accept"), t.review(b._id, "accept")]);
  assert.strictEqual((await t.versions()).length, 2);
  assert.strictEqual((await t.alerts()).filter((x) => x.status === "open").length, 0);
});

test("works with data saved before versioning", async () => {
  const t = await setup("old@test.com", "/old");
  const projectId = new mongoose.Types.ObjectId(t.projectId);
  await Endpoint.collection.insertOne({ projectId, method: "GET", path: "/old", schemaJson: "{}" });
  await DriftEvent.collection.insertMany([{ projectId, changes: [] }, { projectId, changes: [] }]);

  assert.strictEqual(await t.send("number"), "baseline saved");
  assert.deepStrictEqual(await t.alerts(), []);
});

const migrate = require("../src/services/migrate");

test("environments are separate and the key decides which one", async () => {
  const user = await newUser("env@test.com");
  const rotate = (environment) =>
    call(`/projects/${user.projectId}/rotate-key?environment=${environment}`, { token: user.token, body: {} });
  const dev = (await rotate("development")).data.apiKey;
  const send = async (key, type) => (await call("/ingest/events", { key, body: event("/env", type) })).data.result;
  const read = async (route, environment) =>
    (await call(`/${route}?projectId=${user.projectId}&environment=${environment}`, { token: user.token })).data;

  assert.strictEqual(await send(user.key, "number"), "baseline saved");
  assert.strictEqual(await send(dev, "string"), "baseline saved");
  assert.strictEqual(await send(dev, "number"), "differs from baseline");
  assert.strictEqual(await send(user.key, "number"), "matches baseline");
  assert.strictEqual((await read("drift-events", "development")).length, 1);
  assert.strictEqual((await read("drift-events", "production")).length, 0);
  assert.strictEqual((await read("drift-events", "staging")).length, 0);

  await call("/ingest/hits", { key: dev, body: { method: "GET", path: "/env" } });
  assert.strictEqual((await read("endpoints", "development")).length, 1);
  assert.strictEqual((await read("endpoints", "production")).length, 0);

  await rotate("development");
  assert.strictEqual((await call("/ingest/events", { key: dev, body: event("/env", "number") })).status, 401);
  assert.strictEqual(await send(user.key, "number"), "matches baseline");
  assert.strictEqual((await rotate("nonsense")).status, 400);
});

test("moves data saved before environments into Production", async () => {
  const user = await newUser("migrate@test.com");
  const projectId = new mongoose.Types.ObjectId(user.projectId);
  const route = { projectId, method: "GET", path: "/legacy" };
  for (const model of [Endpoint, Usage]) {
    await model.deleteMany({}); // recreate the state of an old database
    await model.collection.createIndex({ projectId: 1, method: 1, path: 1 }, { unique: true });
  }
  await Endpoint.collection.insertOne({ ...route });
  await Usage.collection.insertOne({ ...route, hits: 5, lastSeen: new Date() });

  await migrate();
  await migrate(); // running it again must be harmless

  assert.strictEqual((await Usage.findOne(route)).environment, "production");
  assert.strictEqual(await Endpoint.countDocuments({ ...route, environment: "production" }), 1);
  // The old index is gone, so another environment can use the same route
  await Usage.create({ ...route, environment: "development", hits: 1 });
  await Endpoint.create({ ...route, environment: "development" });
});

async function releaseSetup(email) {
  const t = await setup(email, "/rel");
  const rotated = await call(`/projects/${t.projectId}/rotate-key?environment=release`, { token: t.token, body: {} });
  const releaseKey = rotated.data.apiKey;
  const change = { endpoint: "GET /rel", path: "$.price", from: "number", to: "string" };
  const register = (body, key = releaseKey) =>
    call("/releases", { key, body: { release: "v2", environment: "production", changes: [change], ...body } });
  const sendAs = async (release, properties) => {
    const schema = { type: "object", properties };
    const body = { method: "GET", path: "/rel", schema, release };
    return (await call("/ingest/events", { key: t.key, body })).data.result;
  };
  await t.send("number");
  return { ...t, releaseKey, change, register, sendAs };
}

const price = (type) => ({ price: { type } });

test("a declared change is accepted and recorded", async () => {
  const t = await releaseSetup("rel1@test.com");
  assert.strictEqual((await t.register({})).status, 201);
  assert.strictEqual(await t.sendAs("v2", price("string")), "accepted by release");

  const [alert] = await t.alerts();
  assert.deepStrictEqual([alert.status, alert.release, alert.changes[0].severity], ["accepted", "v2", "breaking"]);
  assert.strictEqual((await t.versions())[0].release, "v2");
});

test("a release name alone or a partial match approves nothing", async () => {
  const t = await releaseSetup("rel2@test.com");
  assert.strictEqual(await t.sendAs("v2", price("string")), "differs from baseline"); // not registered
  await t.register({});
  assert.strictEqual(await t.sendAs("v3", price("string")), "differs from baseline");
  assert.strictEqual(await t.sendAs(undefined, price("string")), "differs from baseline");
  assert.strictEqual(await t.sendAs("v2", price("boolean")), "differs from baseline");
  const extra = { ...price("string"), surprise: { type: "string" } };
  assert.strictEqual(await t.sendAs("v2", extra), "differs from baseline");
  assert.strictEqual((await t.versions()).length, 1);
});

test("releases are limited to their environment and need the release key", async () => {
  const t = await releaseSetup("rel3@test.com");
  assert.strictEqual((await t.register({}, t.key)).status, 401); // the app's own key
  assert.strictEqual((await t.register({ environment: "development" })).status, 201);
  assert.strictEqual(await t.sendAs("v2", price("string")), "differs from baseline");
  assert.strictEqual((await t.register({})).status, 201);
  assert.strictEqual((await t.register({})).status, 409);
  assert.strictEqual((await t.register({ release: "v9", changes: [{ path: "$" }] })).status, 400);
});

test("a rejected change is not revived by a release", async () => {
  const t = await releaseSetup("rel4@test.com");
  await t.sendAs("v2", price("string"));
  const [alert] = await t.alerts();
  await t.review(alert._id, "reject");
  await t.register({});

  assert.strictEqual(await t.sendAs("v2", price("string")), "differs from baseline");
  assert.strictEqual((await t.versions()).length, 1);
});

test("many requests of a declared change create one version", async () => {
  const t = await releaseSetup("rel5@test.com");
  await t.register({});
  await Promise.all(Array.from({ length: 10 }, () => t.sendAs("v2", price("string"))));
  assert.strictEqual((await t.versions()).length, 2);
});

test("an accept that stopped midway can be retried", async () => {
  const t = await setup("crash@test.com");
  await t.send("number");
  await t.send("string");
  const [alert] = await t.alerts();
  // The server stopped after saving version 2 but before moving the baseline
  const first = await SchemaVersion.findOne({ projectId: t.projectId });
  await SchemaVersion.create({
    projectId: t.projectId,
    endpointId: first.endpointId,
    version: 2,
    schemaJson: JSON.stringify(event("/review", "string").schema),
    source: "accepted",
  });

  // The leftover version is skipped, so accepting works on the first try
  assert.strictEqual((await t.review(alert._id, "accept")).data.version, 3);
  assert.strictEqual(await t.send("string"), "matches baseline");
});

test("a retried event is counted once, even when the retries arrive together", async () => {
  const user = await newUser("repeat@test.com");
  const body = { method: "GET", path: "/repeat", eventId: "same-id" };
  const results = await Promise.all(
    Array.from({ length: 5 }, () => call("/ingest/hits", { key: user.key, body }))
  );

  // A retry that arrives mid-processing is told to try again (503)
  assert.ok(results.every((r) => r.status < 300 || r.status === 503));
  assert.strictEqual((await Usage.findOne({ projectId: user.projectId })).hits, 1);
});

test("a failed event can be retried with the same ID", async (t) => {
  t.mock.method(console, "error", () => {});
  const user = await newUser("again@test.com");
  const body = { method: "GET", path: "/again", eventId: "retry-id" };
  const broken = t.mock.method(Usage, "updateOne", async () => {
    throw new Error("database down");
  });
  assert.strictEqual((await call("/ingest/hits", { key: user.key, body })).status, 500);
  broken.mock.restore();
  await new Promise((resolve) => setTimeout(resolve, 100));

  assert.strictEqual((await call("/ingest/hits", { key: user.key, body })).status, 204);
});

test("the detail route returns both schemas and hides other users' alerts", async () => {
  const t = await setup("detail@test.com", "/detail");
  await t.send("number");
  await t.send("string");
  const [alert] = await t.alerts();
  const url = `/drift-events/${alert._id}/detail?projectId=${t.projectId}`;

  const res = await call(url, { token: t.token });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.approvedSchema.properties.price.type, "number");
  assert.strictEqual(res.data.observedSchema.properties.price.type, "string");
  assert.strictEqual(res.data.changes[0].kind, "type_changed");

  const other = await newUser("detailother@test.com");
  assert.strictEqual((await call(url, { token: other.token })).status, 404);
});

test("overview totals count every open alert, not only the latest 50", async () => {
  const user = await newUser("stats@test.com");
  const send = (path, type) => call("/ingest/events", { key: user.key, body: event(path, type) });
  for (let i = 0; i < 52; i++) {
    await send(`/stats${i}`, "number");
    await send(`/stats${i}`, "string");
  }

  const stats = () => call(`/drift-stats?projectId=${user.projectId}`, { token: user.token });
  assert.deepStrictEqual((await stats()).data, { openAlerts: 52, openBreakingChanges: 52, endpointsWithAlerts: 52 });

  const [first] = (await call(`/drift-events?projectId=${user.projectId}`, { token: user.token })).data;
  await call(`/drift-events/${first._id}/reject?projectId=${user.projectId}`, { token: user.token, body: {} });
  assert.deepStrictEqual((await stats()).data, { openAlerts: 51, openBreakingChanges: 51, endpointsWithAlerts: 51 });

  const other = await newUser("stats-other@test.com");
  assert.strictEqual(
    (await call(`/drift-stats?projectId=${user.projectId}`, { token: other.token })).status,
    404,
  );
});

test("profile shows the account, and a password change ends other logins", async () => {
  const user = await newUser("profile@test.com");
  const me = await call("/auth/me", { token: user.token });
  assert.strictEqual(me.data.email, "profile@test.com");
  assert.strictEqual((await call("/auth/me")).status, 401);

  const wrong = await call("/auth/change-password", {
    token: user.token,
    body: { currentPassword: "not-my-password", newPassword: "newpassword1" },
  });
  assert.strictEqual(wrong.status, 403);
  assert.strictEqual((await call("/projects", { token: user.token })).status, 200); // still signed in

  const changed = await call("/auth/change-password", {
    token: user.token,
    body: { currentPassword: "password123", newPassword: "newpassword1" },
  });
  assert.strictEqual(changed.status, 200);
  assert.strictEqual((await call("/projects", { token: user.token })).status, 401);
  assert.strictEqual((await call("/projects", { token: changed.data.token })).status, 200);
  assert.strictEqual((await call("/auth/login", { body: { email: "profile@test.com", password: "newpassword1" } })).status, 200);
});

test("sign out everywhere ends older logins and gives this browser a new token", async () => {
  const user = await newUser("everywhere@test.com");
  const other = await call("/auth/login", { body: { email: "everywhere@test.com", password: "password123" } });

  const res = await call("/auth/sign-out-everywhere", { token: user.token, body: {} });
  assert.strictEqual(res.status, 200);
  assert.strictEqual((await call("/projects", { token: other.data.token })).status, 401);
  assert.strictEqual((await call("/projects", { token: user.token })).status, 401);
  assert.strictEqual((await call("/projects", { token: res.data.token })).status, 200);
});
