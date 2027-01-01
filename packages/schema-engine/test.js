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
test("shows the type that actually arrived", () => {
  const result = learn(inferSchema({ p: 1 }), inferSchema({ p: "1" }));
  assert.strictEqual(result.changes[0].before, "number");
  assert.strictEqual(result.changes[0].after, "string");
});

test("a newly added field can be missing without an alert", () => {
  assert.deepStrictEqual(run({ a: 1 }, { a: 1, b: 2 }, { a: 1 }), [["field_added $.b"], []]);
});

test("hides data used as field names", () => {
  const schema = inferSchema({ users: { "jane@x.com": 1, "550e8400-e29b-41d4-a716-446655440000": 2 } });
  assert.deepStrictEqual(Object.keys(schema.properties.users.properties), ["*"]);
});

test("different dynamic keys do not cause alerts", () => {
  assert.deepStrictEqual(run({ m: { "a@x.com": 1 } }, { m: { "b@x.com": 2 } }, { m: {} }), [[], []]);
});

const { diffSchemas, approveSchema } = require(".");

test("after accepting, the accepted response no longer differs", () => {
  const cases = [
    [{ p: 1 }, { p: "1" }],
    [{ a: 1, b: 2 }, { a: 1 }],
    [{ a: 1 }, { a: null }],
    [{ u: { id: 1 } }, { u: null }],
    [[], [{ a: 1 }]],
    [[{ a: 1 }], [{ a: 1 }, {}]],
    [{ d: [1] }, { d: { x: 1 } }],
  ];
  for (const [first, second] of cases) {
    const approved = inferSchema(first);
    const observed = inferSchema(second);
    assert.notStrictEqual(diffSchemas(approved, observed).length, 0);
    assert.deepStrictEqual(diffSchemas(approveSchema(approved, observed), observed), []);
  }
});

test("accepting a new type drops the old object and array details", () => {
  const { approveSchema: approve } = require("./index");
  const old = { type: "object", properties: { a: { type: "string" } } };
  assert.deepStrictEqual(approve(old, { type: "string" }), { type: "string" });
  assert.deepStrictEqual(approve({ type: "array", items: { type: "number" } }, { type: "number" }), { type: "number" });
});

test("type changes are detected exactly", () => {
  const { inferSchema, diffSchemas } = require("./index");
  const found = (a, b) =>
    diffSchemas(inferSchema(a), inferSchema(b)).map((c) => [c.kind, c.severity, c.path, c.before, c.after]);
  const changed = (path, before, after) => [["type_changed", "breaking", path, before, after]];

  assert.deepStrictEqual(found({ p: 1 }, { p: "1" }), changed("$.p", "number", "string"));
  assert.deepStrictEqual(found({ p: "1" }, { p: 1 }), changed("$.p", "string", "number"));
  assert.deepStrictEqual(found({ p: 1 }, { p: true }), changed("$.p", "number", "boolean"));
  assert.deepStrictEqual(found({ a: { b: 1 } }, { a: { b: "1" } }), changed("$.a.b", "number", "string"));
  assert.deepStrictEqual(found({ a: [{ id: 1 }] }, { a: [{ id: "1" }] }), changed("$.a[].id", "number", "string"));
  // A union must not hide the loss of one of its types
  assert.deepStrictEqual(found([1, "a"], ["a"]), changed("$[]", "number|string", "string"));
  // Null keeps working as before
  assert.deepStrictEqual(found([1, null], [2]), []);
  assert.deepStrictEqual(found({ p: 1 }, { p: null }).map((c) => c[0]), ["became_nullable"]);
});
