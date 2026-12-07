import assert from "node:assert/strict";
import { test } from "vitest";
import { predict } from "./predict";

test("extrapolates the last step linearly by the given number of steps", () => {
  assert.deepEqual(predict({ x: 1, y: 2, z: 3 }, { x: 0, y: 2, z: 1 }, 2), { x: 3, y: 2, z: 7 });
  assert.deepEqual(predict({ x: 1, y: 2, z: 3 }, { x: 0, y: 2, z: 1 }, 0), { x: 1, y: 2, z: 3 });
});
