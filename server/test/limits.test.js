const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = "test-secret";
process.env.INGEST_LIMIT = "3";
delete process.env.REGISTER_LIMIT;

const app = require("../src/app");

let mongo;
let server;
let base;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

const post = (path, body, headers = {}) =>
  fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

const signup = (n) => post("/auth/register", { email: `u${n}@test.com`, password: "password123" });

test("limits new accounts and events per project", async () => {
  const first = await signup(0);
  const { token } = await first.json();
  const auth = { Authorization: `Bearer ${token}` };
  const project = await (await post("/projects", { name: "p" }, auth)).json();

  for (let i = 1; i < 5; i++) assert.strictEqual((await signup(i)).status, 201);
  assert.strictEqual((await signup(5)).status, 429);

  const statuses = [];
  for (let i = 0; i < 4; i++) {
    const res = await post("/ingest/hits", { method: "GET", path: "/a" }, { "x-api-key": project.apiKey });
    statuses.push(res.status);
  }
  assert.deepStrictEqual(statuses, [204, 204, 204, 429]);
});

test("slows down guessing of API keys", async () => {
  let last;
  for (let i = 0; i < 31; i++) last = await post("/ingest/hits", {}, { "x-api-key": "dw_guess" });
  assert.strictEqual(last.status, 429);
});
