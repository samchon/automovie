import assert from "node:assert/strict";
import { test } from "vitest";

import { scoreRecoveryEpipolarMatrix } from "./scoreRecoveryEpipolarMatrix";

test("orders signed Sampson residuals inside and exactly on the pixel gate", (): void => {
  // 3x + 4x' has gradient length 5, so moving x' by 1.25 costs one pixel.
  const matrix: number[] = [0, 0, 4, 0, 0, 0, 3, 0, 0];
  const points: [number, number][] = [[0, 0], [0, 0], [0, 0], [0, 0]];
  const score = scoreRecoveryEpipolarMatrix(
    matrix,
    points,
    [[1.25 + Number.EPSILON, 0], [-1.25, 0], [1.25 - Number.EPSILON, 0], [1.25, 0]],
    1,
  );
  assert.deepEqual(score.indices, [1, 2, 3]);
  assert.equal(score.medianPx, 1);
  assert.equal(score.p90Px, 1);
  assert.deepEqual(scoreRecoveryEpipolarMatrix(
    Array<number>(9).fill(0), points, points, 1,
  ), { indices: [], medianPx: null, p90Px: null });
});
