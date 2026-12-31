import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import { createRecoveryPoseModel } from "./createRecoveryPoseModel";

describe("createRecoveryPoseModel", (): void => {
  test("distinguishes rotational and translational image derivatives", (): void => {
    const model = createRecoveryPoseModel(recoveryStereoChart.pose, recoveryStereoChart.first, recoveryStereoChart.second);
    /** Exact integer numerators over 128, from K2⁻ᵀ E K1⁻¹ for each basis direction. */
    const expected: readonly number[][] = [
      [0, 0, 0, 0, 0, -8, 32, 0, -56],
      [0, 0, 0, -2, 0, 4, 2, 0, -132],
      [0, 0, 0, 0, -1, -1, 0, 1, 1],
      [0, 0, 0, 0, 0, 0, 0, -16, -16],
      [0, 0, 16, 0, 0, 0, 0, 16, 64],
      [-4, 0, 8, 0, -1, -1, -12, 1, 25],
    ];
    assert.deepEqual(model.tangent, [[0, 1, 0], [0, 0, 1]], "translation tangent basis");
    // Products and sums of the chart's small dyadic fractions round exactly.
    assert.deepEqual(
      [model.matrix, ...model.derivatives].map((matrix: number[]): number[] => matrix.map((entry: number): number => 128 * entry)),
      expected,
      "matrix and all five derivatives",
    );
  });

  test("takes the direction of a translation of any length", (): void => {
    assert.deepEqual(
      createRecoveryPoseModel({ ...recoveryStereoChart.pose, translation: [2, 0, 0] }, recoveryStereoChart.first, recoveryStereoChart.second),
      createRecoveryPoseModel({ ...recoveryStereoChart.pose, translation: [1, 0, 0] }, recoveryStereoChart.first, recoveryStereoChart.second),
    );
    assert.throws(
      () => createRecoveryPoseModel({ ...recoveryStereoChart.pose, translation: [0, 0, 0] }, recoveryStereoChart.first, recoveryStereoChart.second),
      { termination: "singular" },
    );
  });
});
