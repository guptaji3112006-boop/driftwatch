const test = require("node:test");
const assert = require("node:assert");
const { inferSchema, compareSchemas } = require(".");

const diff = (a, b) => compareSchemas(inferSchema(a), inferSchema(b));

test("detects number to string", () => {
  assert.strictEqual(diff({ price: 499 }, { price: "499" })[0].kind, "type_changed");
});

test("detects a change in the second array item", () => {
  assert.strictEqual(diff([{ p: 1 }, { p: 2 }], [{ p: 1 }, { p: "2" }]).length, 1);
});

test("empty array is not a change", () => {
  assert.strictEqual(diff([{ p: 1 }], []).length, 0);
});