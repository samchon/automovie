import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRecoveryLeastSquaresStep } from "./IRecoveryLeastSquaresStep";
import { solveRecoveryDampedStep } from "./solveRecoveryDampedStep";

describe("solveRecoveryDampedStep", (): void => {
  test("solves each direction on its own and returns to the original unknowns", (): void => {
    // The design diag(2, 1) with the right side (6, 5) over columns of length 4 and 0.5.
    const found: IRecoveryLeastSquaresStep<number[]> = solveRecoveryDampedStep(
      [{ vector: [1, 0], singular: 2, pull: 6 }, { vector: [0, 1], singular: 1, pull: 5 }],
      [4, 0.5],
      0,
    );
    assert.deepEqual(found.step, [0.75, 10]);
    assert.equal(found.length, Math.sqrt(3 * 3 + 5 * 5));
    // The whole cost (36 + 25) / 2 vanishes.
    assert.equal(found.predicted, 30.5);
  });

  test("shortens a damped direction and predicts the smaller decrease", (): void => {
    // With σ = 1, b = 4 and λ = 1 the minimizer is 2 and ‖Az − b‖² / 2 falls from 8 to 2.
    const found: IRecoveryLeastSquaresStep<number[]> = solveRecoveryDampedStep(
      [{ vector: [1], singular: 1, pull: 4 }], [1], 1,
    );
    assert.deepEqual(found, { step: [2], length: 2, predicted: 6 });
  });

  test("leaves open directions and unknowns without a column where they are", (): void => {
    const found: IRecoveryLeastSquaresStep<number[]> = solveRecoveryDampedStep(
      [{ vector: [1, 0], singular: 1, pull: 3 }, { vector: [0, 1], singular: 0, pull: 0 }],
      [1, 0],
      0,
    );
    assert.deepEqual(found, { step: [3, 0], length: 3, predicted: 4.5 });
  });
});
