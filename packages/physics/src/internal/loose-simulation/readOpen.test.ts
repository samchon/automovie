import assert from "node:assert/strict";
import { test } from "vitest";

import { readOpen } from "./readOpen";

test("a hold that is drawn shut begins and ends without a speed", (): void => {
  const hold = { during: { start: 2, end: 9 }, closes: 4 };
  assert.deepEqual([1, 2, 4, 6, 8].map((second) => readOpen(hold, second)), [1, 1, 0.5, 0, 0]);
  assert.ok(1 - readOpen(hold, 2.004) < 1e-5);
  assert.ok(readOpen(hold, 5.996) < 1e-5);
});

test("a hold whose ends meet leaves nothing open", (): void => {
  assert.equal(readOpen({ during: { start: 0, end: 1 } }, 0), 0);
  assert.equal(readOpen({ during: { start: -Infinity, end: Infinity }, closes: 1 }, 0), 0);
});
