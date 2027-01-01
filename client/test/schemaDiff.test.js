import { test } from "node:test";
import assert from "node:assert";
import { arrayLocation, diffSchemas, flattenSchema, parentPath, summarise } from "../src/lib/schemaDiff.js";

const obj = (properties) => ({ type: "object", properties });
const optional = (node) => ({ ...node, optional: true });
const num = { type: "number" };
const str = { type: "string" };
const changed = (approved, observed) => diffSchemas(approved, observed).filter((r) => r.status !== "same");

test("flattens nested objects and arrays into full paths", () => {
  const schema = obj({
    user: obj({ name: str }),
    items: { type: "array", items: obj({ id: num }) },
  });
  assert.deepStrictEqual(
    [...flattenSchema(schema).keys()],
    ["$", "$.user", "$.user.name", "$.items", "$.items[]", "$.items[].id"],
  );
});

test("reports an added field inside a nested object", () => {
  const rows = changed(obj({ user: obj({ name: str }) }), obj({ user: obj({ name: str, email: str }) }));
  assert.deepStrictEqual(rows, [{ path: "$.user.email", status: "added", before: null, after: "string" }]);
});

test("reports a removed required field and ignores a removed optional one", () => {
  assert.deepStrictEqual(changed(obj({ a: num, b: str }), obj({ a: num })), [
    { path: "$.b", status: "removed", before: "string", after: null },
  ]);
  assert.deepStrictEqual(changed(obj({ a: num, b: optional(str) }), obj({ a: num })), []);
});

test("reports a required field made optional as removed, like the backend", () => {
  const rows = changed(obj({ a: num }), obj({ a: optional(num) }));
  assert.strictEqual(rows[0].status, "removed");
});

test("reports a type change on an array item with both types", () => {
  const approved = { type: "array", items: obj({ price: num }) };
  const observed = { type: "array", items: obj({ price: str }) };
  assert.deepStrictEqual(changed(approved, observed), [
    { path: "$[].price", status: "modified", before: "number", after: "string" },
  ]);
});

test("reports a union type change with the observed union as after", () => {
  const rows = changed(obj({ p: num }), obj({ p: { type: "number|string" } }));
  assert.deepStrictEqual(rows, [{ path: "$.p", status: "modified", before: "number", after: "number|string" }]);
});

test("reports a new field inside array items", () => {
  const approved = { type: "array", items: obj({ id: num }) };
  const observed = { type: "array", items: obj({ id: num, name: str }) };
  assert.deepStrictEqual(changed(approved, observed), [
    { path: "$[].name", status: "added", before: null, after: "string" },
  ]);
});

test("reports items added to an array that was empty before", () => {
  const rows = changed({ type: "array", items: {} }, { type: "array", items: obj({ id: num }) });
  assert.deepStrictEqual(rows.map((r) => `${r.status} ${r.path}`), ["added $[]", "added $[].id"]);
});

test("counts each kind of change", () => {
  const rows = diffSchemas(obj({ a: num, b: str }), obj({ a: str, c: num }));
  assert.deepStrictEqual(summarise(rows), { added: 1, removed: 1, modified: 1 });
});

test("finds the parent object and the array for a path", () => {
  assert.strictEqual(parentPath("$[].price"), "$[]");
  assert.strictEqual(parentPath("$.user.name"), "$.user");
  assert.strictEqual(parentPath("$.a"), "$");
  assert.strictEqual(parentPath("$"), null);
  assert.strictEqual(arrayLocation("$.items[].id"), "$.items");
  assert.strictEqual(arrayLocation("$[][].x"), "$[]");
  assert.strictEqual(arrayLocation("$.user.name"), null);
});
