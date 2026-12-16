import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { isRecoveryPhotoLensRegular } from "./isRecoveryPhotoLensRegular";

test("refuses to certify a radial fold or strong tangential warp", (): void => {
  const lens: IRecoveryPhotoLens = {
    matrix: [1200, 0, 500, 0, 1200, 300, 0, 0, 1],
    distortion: [-1, 0, 0, 0],
  };
  // Along a radius r the image coordinate is r - r³. Its derivative
  // vanishes at 1/√3. Only the smaller disk is invertible.
  assert.ok(isRecoveryPhotoLensRegular(lens, 0.5));
  assert.ok(!isRecoveryPhotoLensRegular(lens, 0.6));
  // On y = 0 and p2 = -1 the first component is x - 3x².
  assert.ok(!isRecoveryPhotoLensRegular({ ...lens, distortion: [0, 0, 0, -1] }, 0.25));
});

test("covers the fourth-power radial slope and both tangential axes", (): void => {
  const matrix: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  // Along any radial line r − r⁵ has zero slope at 5^(−1/4).
  const radial: IRecoveryPhotoLens = { matrix, distortion: [0, -1, 0, 0] };
  assert.ok(isRecoveryPhotoLensRegular(radial, 0.65));
  assert.ok(!isRecoveryPhotoLensRegular(radial, 0.67));
  for (const distortion of [[0, 0, -1, 0], [0, 0, 0, -1]] as const) {
    // Along the corresponding axis r − 3r² folds at 1/6.
    assert.ok(isRecoveryPhotoLensRegular({ matrix, distortion }, 0.1));
    assert.ok(!isRecoveryPhotoLensRegular({ matrix, distortion }, 1 / 6));
    // 8r equals one here. Even a value one ULP below can be
    // unresolved once the interval operations are rounded outward.
    assert.ok(!isRecoveryPhotoLensRegular({ matrix, distortion }, 0.125 - 2 ** -56));
  }
});
