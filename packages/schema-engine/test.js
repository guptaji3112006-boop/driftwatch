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

// Regression tests for heterogeneous arrays, nested arrays and accepted changes
const engine = require("./index");
// Compare the form that is saved as JSON, so "optional: undefined" does not matter
const infer = (data) => JSON.parse(JSON.stringify(engine.inferSchema(data)));

test("the sample response infers the expected schema", () => {
  const schema = infer([
    { id: "ord_1001", userId: 1, status: "paid", total: 1999, items: [{ productId: "prod_2", quantity: 1 }] },
    { id: "ord_1002", userId: 2, sku: "pending", total: "998", items: [{ productId: "prod_1", quantity: 2 }] },
  ]);
  assert.deepStrictEqual(schema.items.properties, {
    id: { type: "string" },
    userId: { type: "number" },
    status: { type: "string", optional: true },
    sku: { type: "string", optional: true },
    total: { type: "number|string" },
    items: {
      type: "array",
      items: { type: "object", properties: { productId: { type: "string" }, quantity: { type: "number" } } },
    },
  });
});

test("infers fields from every array item, not only the first", () => {
  const top = infer([{ a: 1 }, { a: 2 }, { a: 3, b: "x" }]);
  assert.deepStrictEqual(top.items.properties.b, { type: "string", optional: true });
});

test("merges nested arrays with different item types", () => {
  const tags = infer([{ tags: ["a"] }, { tags: [1] }]).items.properties.tags;
  assert.deepStrictEqual(tags, { type: "array", items: { type: "number|string" } });
  const matrix = infer([[1, 2], ["a"]]);
  assert.deepStrictEqual(matrix.items, { type: "array", items: { type: "number|string" } });
  assert.deepStrictEqual(infer([{ tags: [] }, { tags: ["x"] }]).items.properties.tags, {
    type: "array",
    items: { type: "string" },
  });
});

test("fields inside nested array items are optional when missing from some items", () => {
  const deep = infer([{ t: [{ x: 1 }] }, { t: [{ x: 2 }] }, { t: [{ y: 1 }] }]).items.properties.t.items
    .properties;
  assert.deepStrictEqual(deep, { x: { type: "number", optional: true }, y: { type: "number", optional: true } });
  const object = infer([{ o: { a: 1 } }, {}, { o: { a: 2 } }]).items.properties.o;
  assert.deepStrictEqual(object, { type: "object", optional: true, properties: { a: { type: "number" } } });
});

test("a field missing from some items does not raise an alert", () => {
  const approved = infer([{ id: 1, sku: "a" }, { id: 2 }]);
  assert.deepStrictEqual(engine.diffSchemas(approved, infer([{ id: 3 }])), []);
  assert.deepStrictEqual(
    engine.diffSchemas(approved, infer([{ id: 3, sku: "z" }, { id: 4, sku: "y" }])),
    [],
  );
});

test("a field removed from every item is still breaking", () => {
  const approved = infer([{ id: 1, name: "a" }]);
  const found = engine.diffSchemas(approved, infer([{ id: 2 }])).map((c) => [c.kind, c.severity, c.path]);
  assert.deepStrictEqual(found, [["field_removed", "breaking", "$[].name"]]);
});

test("a field added by an accepted change is not required afterwards", () => {
  const approved = engine.approveSchema(
    infer([{ id: 1 }]),
    infer([{ id: "a", extra: true }]),
  );
  assert.deepStrictEqual(engine.diffSchemas(approved, infer([{ id: "b" }])), []);
});

test("reports fields that became required or optional, without raising an alert for becoming required", () => {
  const approved = infer([{ id: 1, sku: "a" }, { id: 2 }]);
  const allHaveSku = infer([{ id: 3, sku: "b" }]);
  assert.deepStrictEqual(engine.requirementChanges(approved, allHaveSku), [
    { path: "$[].sku", change: "became_required" },
  ]);
  assert.deepStrictEqual(engine.diffSchemas(approved, allHaveSku), []);

  const strict = infer([{ id: 1, name: "a" }]);
  const someMissing = infer([{ id: 2, name: "b" }, { id: 3 }]);
  assert.deepStrictEqual(engine.requirementChanges(strict, someMissing), [
    { path: "$[].name", change: "became_optional" },
  ]);
});
