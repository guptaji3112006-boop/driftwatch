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
const { learn } = require(".");

// Feeds responses one by one and returns the changes from each
function run(first, ...rest) {
  let known = inferSchema(first);
  return rest.map((body) => {
    const result = learn(known, inferSchema(body));
    known = result.schema;
    return result.changes.map((c) => `${c.kind} ${c.path}`);
  });
}

test("reports a type change only once", () => {
  assert.deepStrictEqual(run({ p: 1 }, { p: "1" }, { p: 1 }, { p: "1" }), [["type_changed $.p"], [], []]);
});

test("reports a missing required field only once", () => {
  assert.deepStrictEqual(run({ a: 1 }, {}, { a: 1 }, {}), [["field_removed $.a"], [], []]);
});

test("ignores a field that is optional inside an array", () => {
  assert.deepStrictEqual(run([{ a: 1 }, {}], [{}], [{ a: 2 }]), [[], []]);
});

test("null is a warning once, and object fields are remembered", () => {
  assert.deepStrictEqual(run({ u: { id: 1 } }, { u: null }, { u: { id: 2 } }, { u: { id: "2" } }), [
    ["became_nullable $.u"],
    [],
    ["type_changed $.u.id"],
  ]);
});