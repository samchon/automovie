import assert from "node:assert/strict";
import { test } from "vitest";

import { digest } from "./digest.ts";
import { digestValue } from "./digestValue.ts";

test("a shared object and its equal copy have one value digest", () => {
  const span = { start: 0, end: 1 };
  const shared = { rounds: [span, span], limits: [{ interval: span }] };
  const copied = structuredClone({ rounds: [span, { ...span }], limits: [{ interval: { ...span } }] });
  assert.notEqual(digest(shared), digest(copied));
  assert.equal(digestValue(shared), digestValue(copied));
});

test.each([
  ["a number", { a: 1 }, { a: 2 }],
  ["a negative zero", [0], [-0]],
  ["an absent value", {}, { a: undefined }],
  ["the order of properties", { a: 1, b: 2 }, { b: 2, a: 1 }],
  ["the order of elements", [{ a: 1 }, { a: 2 }], [{ a: 2 }, { a: 1 }]],
  ["a list and a record", [1], { 0: 1 }],
  ["a view", { at: Float64Array.of(1) }, { at: Float64Array.of(2) }],
  ["the kind of a view", { at: new Float32Array(2) }, { at: new Float64Array(1) }],
  ["a literal key", Object.fromEntries([["__proto__", 1]]), {}],
  ["a literal mark", [{ digest: digest([]) }], [[]]],
])("%s changes the value digest", (_name, a, b) => {
  assert.notEqual(digestValue(a), digestValue(b));
  assert.equal(digestValue(a), digestValue(structuredClone(a)));
});

test("a value that contains itself is refused", () => {
  const circle: unknown[] = [];
  circle.push({ circle });
  assert.throws(() => digestValue(circle), /contains itself/u);
});

test("value comparison rejects fields the observation format cannot represent", () => {
  for (const input of [
    { [Symbol()]: 1 },
    Object.assign([1], { extra: 2 }),
    Object.defineProperty({}, "hidden", { value: 3 }),
    Object.defineProperty([], "0", { value: 4 }),
  ]) {
    assert.throws(() => digest(input), TypeError);
    assert.throws(() => digestValue(input), TypeError);
  }
});

test("nested collections compare by value and visit a shared child only once", () => {
  let reads = 0;
  const child = { get limit() { ++reads; return -0; } };
  const shared = new Map([["first", child], ["second", child]]);
  const copies = new Map([["first", { limit: -0 }], ["second", { limit: -0 }]]);
  assert.equal(digestValue([shared, shared]), digestValue([copies, structuredClone(copies)]));
  assert.equal(reads, 1);
  copies.get("second")!.limit = 0;
  assert.notEqual(digestValue(shared), digestValue(copies));
});
