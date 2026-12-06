import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { predictRecoveryMapDecrease } from "./predictRecoveryMapDecrease";

describe("predictRecoveryMapDecrease", (): void => {
  const oneRow: Parameters<typeof predictRecoveryMapDecrease>[0] = [{ cameraRows: [[1]], pointRows: [[0, 0, 1]], right: [0] }];
  const silentRow: Parameters<typeof predictRecoveryMapDecrease>[0] = [
    { cameraRows: [[1], [0]], pointRows: [[0, 0, 1], [1, 0, 0]], right: [0, 0] },
  ];
  const gradient: readonly number[] = [1, 0, 0, 2];
  const increment: readonly number[] = [1, 0, 0, 1];

  test("predicts the Gauss-Newton change including silent rows", (): void => {
    // The linear term is 3, and the only changing row contributes 2 * 2 / 2.
    // The predicted change is -5.
    const cases: [string, Parameters<typeof predictRecoveryMapDecrease>[0]][] = [
      ["one row", oneRow],
      ["a silent row", silentRow],
    ];
    for (const [label, rows] of cases)
      assert.equal(predictRecoveryMapDecrease(rows, gradient, increment), -5, label);
  });

  test("uses the applied update with separate camera and landmark coordinates", (): void => {
    const rows: Parameters<typeof predictRecoveryMapDecrease>[0] = [
      { cameraRows: [[2]], pointRows: [[1, 0, 0]], right: [9] },
      { cameraRows: [[-1]], pointRows: [[0, 0, 2]], right: [3] },
    ];
    // The linear change is -16. The rows change by 2 + 2 = 4 and -1 + 2 = 1,
    // so the prediction is 16 - (16 + 1) / 2.
    assert.equal(predictRecoveryMapDecrease(rows, [-8, -2, 0, 0, 0, 0, -4], [1, 2, 0, 0, 0, 0, 1]), 7.5);
  });

  test("returns null when its own arithmetic overflows", (): void => {
    assert.equal(predictRecoveryMapDecrease(oneRow, [Number.MAX_VALUE, 0, 0, 0], [Number.MAX_VALUE, 0, 0, 0]), null);
  });

  test("refuses an increment of another width and incomplete rows", (): void => {
    assert.throws(() => predictRecoveryMapDecrease(oneRow, gradient, [1, 0, 0]), /matching physical coordinates/u);
    assert.throws(
      () => predictRecoveryMapDecrease([{ ...oneRow[0], right: [] }], gradient, increment),
      /matching complete original rows/u,
    );
    assert.throws(
      () => predictRecoveryMapDecrease([{ cameraRows: [[1, 0]], pointRows: [[0, 0, 1]], right: [0] }], gradient, increment),
      /original block layout/u,
    );
  });
});
