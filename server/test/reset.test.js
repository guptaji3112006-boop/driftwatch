const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = "test-secret";
process.env.APP_URL = "http://example.test";
process.env.BREVO_API_KEY = "test";
process.env.MAIL_FROM = "from@example.test";

// Catch the email instead of sending it
const realFetch = global.fetch;
const emails = [];
global.fetch = (url, options) => {
  if (!String(url).startsWith("https://api.brevo.com")) return realFetch(url, options);
  emails.push(JSON.parse(options.body));
  return Promise.resolve(new Response("{}", { status: 201 }));
};

const app = require("../src/app");

let mongo;
let server;
let base;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api/auth`;
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

const post = (path, body) =>
  realFetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

test("a reset link changes the password only once", async () => {
  const email = "a@example.test";
  await post("/register", { email, password: "oldpassword" });

  assert.strictEqual((await post("/forgot-password", { email: "nobody@example.test" })).status, 200);
  assert.strictEqual(emails.length, 0);

  assert.strictEqual((await post("/forgot-password", { email })).status, 200);
  const token = emails[0].textContent.match(/#reset=([0-9a-f]+)/)[1];

  assert.strictEqual((await post("/reset-password", { token, password: "newpassword" })).status, 200);
  assert.strictEqual((await post("/reset-password", { token, password: "otherpassword" })).status, 400);
  assert.strictEqual((await post("/login", { email, password: "oldpassword" })).status, 401);
  assert.strictEqual((await post("/login", { email, password: "newpassword" })).status, 200);
});
