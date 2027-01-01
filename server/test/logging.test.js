const { test } = require("node:test");
const assert = require("node:assert");
const app = require("../src/app");

test("each API request is logged once, without secrets", async (t) => {
  const lines = [];
  t.mock.method(console, "log", (line) => lines.push(line));
  const server = app.listen(0);
  const res = await fetch(`http://localhost:${server.address().port}/api/nothing?token=secret`, {
    headers: { "x-api-key": "dw_secret" },
  });
  await res.text();
  await new Promise((resolve) => setTimeout(resolve, 50));
  server.close();

  assert.strictEqual(lines.length, 1);
  const entry = JSON.parse(lines[0]);
  assert.deepStrictEqual([entry.level, entry.method, entry.status], ["warn", "GET", 404]);
  assert.strictEqual(entry.requestId, res.headers.get("x-request-id"));
  assert.ok(!lines[0].includes("secret"));
});
