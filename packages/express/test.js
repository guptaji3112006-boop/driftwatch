const test = require("node:test");
const assert = require("node:assert");
const express = require("express");
const { trackUsage } = require("./src/usage");

test("records successful and failed calls with the full path", async () => {
  const hits = [];
  const app = express();
  const router = express.Router();

  app.use((req, res, next) => {
    trackUsage(req, res, { onHit: (hit) => hits.push(`${hit.path} ${hit.statusCode}`) });
    next();
  });
  router.get("/:id", (req, res) => res.send("ok"));
  router.get("/:id/fail", (req, res, next) => next(new Error("boom")));
  app.use("/api/items", router);
  app.use((err, req, res, next) => res.status(500).send("error"));

  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  await fetch(`${base}/api/items/1`);
  await fetch(`${base}/api/items/1/fail`);
  await fetch(`${base}/nothing`);
  await new Promise((resolve) => setTimeout(resolve, 50));
  server.close();

  assert.deepStrictEqual(hits, ["/api/items/:id 200", "/api/items/:id/fail 500"]);
});
const { routePath } = require("./src/routePath");

test("replaces real IDs in the mounted part of a path", () => {
  const route = { path: "/posts" };
  assert.strictEqual(routePath({ baseUrl: "/users/111", route }), "/users/:id/posts");
  assert.strictEqual(routePath({ baseUrl: "/o/507f1f77bcf86cd799439011", route }), "/o/:id/posts");
  assert.strictEqual(routePath({ baseUrl: "/api/v1/products", route: { path: "/:id" } }), "/api/v1/products/:id");
});

test("names array routes and allows custom naming", () => {
  assert.strictEqual(routePath({ baseUrl: "", route: { path: ["/a", "/b"] } }), "/a|/b");
  const normalize = (p) => p.replace("/shops/acme", "/shops/:shop");
  assert.strictEqual(routePath({ baseUrl: "/shops/acme", route: { path: "/" } }, normalize), "/shops/:shop/");
});

const { createTransport } = require("./src/transport");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// A fake DriftWatch server that answers with each status in turn, then 200
async function fakeServer(statuses = []) {
  const received = [];
  const app = express();
  app.post("/events", express.json(), (req, res) => {
    received.push(req.body);
    res.sendStatus(statuses.shift() || 200);
  });
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  return { received, server, endpoint: `http://localhost:${server.address().port}/events` };
}

const quick = { retryDelays: [10, 10, 10] };

test("retries a failing server with the same event ID", async () => {
  const fake = await fakeServer([503, 429]);
  createTransport({ ...quick, endpoint: fake.endpoint }).send({ n: 1 });
  await wait(300);
  fake.server.close();

  assert.strictEqual(fake.received.length, 3);
  assert.strictEqual(new Set(fake.received.map((e) => e.eventId)).size, 1);
});

test("does not retry a wrong key", async () => {
  const fake = await fakeServer([401, 401]);
  const errors = [];
  createTransport({ ...quick, endpoint: fake.endpoint, onError: (e) => errors.push(e.message) }).send({});
  await wait(200);
  fake.server.close();

  assert.strictEqual(fake.received.length, 1);
  assert.deepStrictEqual(errors, ["DriftWatch replied 401"]);
});

test("gives up after a slow server keeps timing out, without blocking the caller", async () => {
  const server = require("node:http").createServer(() => {}); // never answers
  await new Promise((resolve) => server.listen(0, resolve));
  const errors = [];
  const transport = createTransport({
    endpoint: `http://localhost:${server.address().port}`,
    timeoutMs: 30,
    retryDelays: [10],
    onError: (e) => errors.push(e),
  });

  const start = Date.now();
  transport.send({});
  assert.ok(Date.now() - start < 20);
  await wait(300);
  server.closeAllConnections();
  server.close();
  assert.strictEqual(errors.length, 1);
});

test("drops the oldest events when the queue is full", async () => {
  const fake = await fakeServer();
  const errors = [];
  const transport = createTransport({ endpoint: fake.endpoint, maxQueue: 2, onError: (e) => errors.push(e) });
  for (let n = 1; n <= 10; n++) transport.send({ n });
  await wait(300);
  fake.server.close();

  // Four were already being sent, two waited, and four were dropped
  assert.deepStrictEqual(fake.received.map((e) => e.n).sort((a, b) => a - b), [1, 2, 3, 4, 9, 10]);
  assert.strictEqual(errors.length, 4);
});

test("flush delivers waiting events before shutdown, and stats report it", async () => {
  let calls = 0;
  const server = require("http").createServer((req, res) => {
    req.resume();
    res.statusCode = ++calls === 1 ? 503 : 200; // fails once, then recovers
    res.end();
  });
  await new Promise((resolve) => server.listen(0, resolve));
  const transport = createTransport({ endpoint: `http://localhost:${server.address().port}`, retryDelays: [60000] });

  transport.send({});
  await wait(200); // now waiting a full minute to retry
  assert.strictEqual(transport.stats().queued, 1);
  assert.strictEqual(await transport.flush(2000), true);

  const { sent, failed, queued, lastSuccessAt } = transport.stats();
  assert.deepStrictEqual([sent, failed, queued, Boolean(lastSuccessAt)], [1, 0, 0, true]);
  server.closeAllConnections();
  server.close();
});

test("flush gives up after its time limit", async () => {
  const transport = createTransport({ endpoint: "http://localhost:1", retryDelays: [60000] });
  transport.send({});
  assert.strictEqual(await transport.flush(200), false);
  assert.strictEqual(transport.stats().queued, 1);
});
