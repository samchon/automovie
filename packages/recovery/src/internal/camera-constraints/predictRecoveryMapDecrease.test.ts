import { assert, describe, test } from "../../../../../test/src/support/unit";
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
    for (const [label, rows] of [
      ["one row", oneRow],
      ["a silent row", silentRow],
    ] as const)
      assert.equal(predictRecoveryMapDecrease(rows, gradient, increment), -5, label);
  });

  test("refuses an increment of another width", (): void => {
    assert.throws(() => predictRecoveryMapDecrease(oneRow, gradient, [1, 0, 0]), /matching physical coordinates/u);
  });
});
