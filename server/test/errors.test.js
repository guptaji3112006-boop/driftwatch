const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = "test-secret";
const app = require("../src/app");
const User = require("../src/models/User");

let mongo;
let server;
let base;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

const login = (body) =>
  fetch(`${base}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body });

test("bad and oversized requests get a short JSON message", async () => {
  for (const [body, status] of [["{bad", 400], [JSON.stringify({ a: "x".repeat(300000) }), 413]]) {
    const res = await login(body);
    const text = await res.text();

    assert.strictEqual(res.status, status);
    assert.ok(JSON.parse(text).message);
    assert.ok(!text.includes("node_modules"));
  }
});

test("a server failure hides its details", async (t) => {
  t.mock.method(console, "error", () => {});
  t.mock.method(User, "findOne", async () => {
    throw new Error("secret database detail");
  });
  const res = await login(JSON.stringify({ email: "a@b.co", password: "password123" }));

  assert.strictEqual(res.status, 500);
  assert.deepStrictEqual(await res.json(), { message: "Something went wrong" });
});

test("unknown API routes return JSON 404", async () => {
  const res = await fetch(`${base}/api/nothing`);
  assert.strictEqual(res.status, 404);
  assert.strictEqual((await res.json()).message, "Not found");
});

// Keep last: it disconnects the database
test("health follows the database connection", async () => {
  assert.strictEqual((await fetch(`${base}/health`)).status, 200);
  await mongoose.disconnect();
  assert.strictEqual((await fetch(`${base}/health`)).status, 503);
});
