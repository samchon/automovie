import assert from "node:assert/strict";
import { test } from "vitest";

import { walkRecoveryBoundaryCycles } from "./walkRecoveryBoundaryCycles";

test("closes every border and refuses one that ends or runs into another", (): void => {
  assert.deepEqual(walkRecoveryBoundaryCycles(new Map([[4, 1], [7, 8], [1, 2], [8, 9], [2, 4], [9, 7]])), [[4, 1, 2], [7, 8, 9]]);
  assert.deepEqual(walkRecoveryBoundaryCycles(new Map()), []);
  assert.equal(walkRecoveryBoundaryCycles(new Map([[1, 2], [2, 3]])), null);
  assert.equal(walkRecoveryBoundaryCycles(new Map([[1, 2], [2, 3], [3, 2]])), null);
});
