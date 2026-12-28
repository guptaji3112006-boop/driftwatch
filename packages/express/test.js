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