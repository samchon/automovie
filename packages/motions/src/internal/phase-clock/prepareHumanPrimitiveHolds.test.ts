import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareHumanPrimitiveHolds } from "./prepareHumanPrimitiveHolds";

test("holds its seconds from its start up to, not including, its end", () => {
  const holds: (t: number) => boolean = prepareHumanPrimitiveHolds({ start: 0.5, end: 1 }, 2);
  assert.deepEqual([0.4, 0.5, 0.99, 1].map(holds), [false, true, true, false]);
});

test("keeps the action's last instant in a window that ends with the action or after it", () => {
  assert.equal(prepareHumanPrimitiveHolds({ start: 0.5, end: 2 }, 2)(2), true);
  assert.equal(prepareHumanPrimitiveHolds({ start: 0.5, end: 3 }, 2)(2.5), true);
});

test("holds a window of no length at its instant alone", () => {
  const holds: (t: number) => boolean = prepareHumanPrimitiveHolds({ start: 1, end: 1 }, 2);
  assert.deepEqual([0.99, 1, 1.01].map(holds), [false, true, false]);
});
