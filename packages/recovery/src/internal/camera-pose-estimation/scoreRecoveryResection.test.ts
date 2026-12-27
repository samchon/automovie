import assert from "node:assert/strict";
import { test } from "vitest";

import { scoreRecoveryResection } from "./scoreRecoveryResection";

test("caps invisible points and separates either side of the inclusive pixel gate", (): void => {
  const unit: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const below: number = 1 - Number.EPSILON;
  const above: number = 1 + Number.EPSILON;
  const pixel: [number, number] = [71, 23];
  const score = scoreRecoveryResection(
    { rotation: unit, translation: [0, 0, 0] },
    [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, -1], [0, 0, 0], [4, 6, 2]],
    [[0, -below], [1, 0], [above, 0], [0, 0], [0, 0], [2, 3]],
    unit, 1, pixel,
  );
  assert.deepEqual(score.indices, [0, 1, 5]);
  assert.equal(score.cost, below * below + 1 + 1 + 1 + 1);
  assert.deepEqual(pixel, [2, 3]);
});
