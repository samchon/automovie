import assert from "node:assert/strict";
import { test } from "vitest";

import { recoveryNorm } from "./recoveryNorm";

test("a column's length includes the last row when squared entries would overflow or underflow", () => {
  for (const scale of [1e-250, 1, 1e250]) {
    const column = Float64Array.of(2 * scale, -scale, 2 * scale, 0, -4 * scale);
    assert.equal(recoveryNorm(column), 5 * scale);
    assert.equal(recoveryNorm(column.reverse()), 5 * scale);
  }
});

test("an empty residual, one reading and a matrix each use every coefficient", () => {
  assert.equal(recoveryNorm([]), 0);
  assert.equal(recoveryNorm([-7]), 7);
  assert.equal(recoveryNorm([1, 2, -2]), 3);
  assert.equal(recoveryNorm([1, -1, 1, -1]), 2);
  assert.equal(recoveryNorm(new Float64Array(9)), 0);
  const column = new Float64Array(262144).fill(1);
  assert.equal(recoveryNorm(column), 512);
});
