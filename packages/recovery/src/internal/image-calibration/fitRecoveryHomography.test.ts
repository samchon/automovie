import { assert, describe, test } from "../../../../../test/src/support/unit";
import { fitRecoveryHomography } from "./fitRecoveryHomography";

describe("fitRecoveryHomography", (): void => {
  test("recovers the independent affine holdout and its reverse transfer", (): void => {
    const result = fitRecoveryHomography(
      [[0, 0], [2, 0], [0, 2], [2, 2], [1, 0.5]],
      [[1, -2], [5, -2], [1, 4], [5, 4], [3, -0.5]],
      1e-8,
      96,
    );
    // The fitted chart is x' = 2x + 1 and y' = 3y - 2, independent of scale.
    assertTransfer(result.matrix, 5, 1, 11, 1);
    assertTransfer(result.inverse, 11, 1, 5, 1);
    assert.ok(result.designSingularRatio >= 1e-8);
  });

  test("refuses a missing match and a rank-degenerate collinear design", (): void => {
    assert.throws(
      () => fitRecoveryHomography([[0, 0], [1, 0], [0, 1], [1, 1]], [], 1e-8, 96),
      /at least four paired points/u,
    );
    const line: readonly (readonly [number, number])[] = [[0, 0], [1, 0], [2, 0], [3, 0]];
    assert.throws(() => fitRecoveryHomography(line, line, 1e-8, 96), /rank-degenerate design/u);
  });
});

function assertTransfer(matrix: readonly number[], x: number, y: number, u: number, v: number): void {
  const z: number = matrix[6]! * x + matrix[7]! * y + matrix[8]!;
  assert.ok(Math.abs((matrix[0]! * x + matrix[1]! * y + matrix[2]!) / z - u) <= 1e-10);
  assert.ok(Math.abs((matrix[3]! * x + matrix[4]! * y + matrix[5]!) / z - v) <= 1e-10);
}
