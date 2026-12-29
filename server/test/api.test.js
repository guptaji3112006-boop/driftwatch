const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Uses a temporary database, never your real one
process.env.JWT_SECRET = "test-secret";
process.env.REGISTER_LIMIT = "1000"; // these tests create many accounts

const app = require("../src/app");
const Endpoint = require("../src/models/Endpoint");
const DriftEvent = require("../src/models/DriftEvent");
const Usage = require("../src/models/Usage");
const User = require("../src/models/User");

let mongo;
let server;
let base;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([Endpoint, Usage, User].map((model) => model.init())); // build unique indexes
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

  assert.ok(results.every((r) => r.status < 300));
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

test("simultaneous different changes are all remembered", async () => {
  const user = await newUser("mixed@test.com");
  await call("/ingest/events", { key: user.key, body: event("/mixed", "number") });
  await Promise.all(
    ["string", "boolean"].map((type) => call("/ingest/events", { key: user.key, body: event("/mixed", type) }))
  );

  const endpoint = await Endpoint.findOne({ projectId: user.projectId });
  assert.strictEqual(JSON.parse(endpoint.schemaJson).properties.price.type, "boolean|number|string");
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
  const { inferSchema } = require("schema-engine");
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
