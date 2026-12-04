import type { IAutoMovieRecoveryMapJointBlock } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { updateRecoveryRegularization } from "../camera-sparse-fit/updateRecoveryRegularization";
import { predictRecoveryMapDecrease } from "./predictRecoveryMapDecrease";

describe("camera map decrease and regularization", (): void => {
  test("uses the applied update with separate camera and landmark coordinates", (): void => {
    const rows: IAutoMovieRecoveryMapJointBlock[] = [
      { cameraRows: [[2]], pointRows: [[1, 0, 0]], right: [9] },
      { cameraRows: [[-1]], pointRows: [[0, 0, 2]], right: [3] },
    ];
    const gradient: number[] = [-8, -2, 0, 0, 0, 0, -4];
    const step: number[] = [1, 2, 0, 0, 0, 0, 1];
    // The linear change is -16. The two row changes are four and one.
    assert.equal(predictRecoveryMapDecrease(rows, gradient, step), 7.5);
    assert.throws(() => predictRecoveryMapDecrease(rows, gradient, []), /matching physical coordinates/u);
    assert.throws(
      () => predictRecoveryMapDecrease([{ ...rows[0]!, right: [] }, rows[1]!], gradient, step),
      /matching complete original rows/u,
    );
  });

  test("changes damping only for a supported positive agreement", (): void => {
    const accurate = updateRecoveryRegularization(12, 10, 10);
    assert.deepEqual(accurate, {
      supported: true, reason: "accepted-agreement", previousDamping: 12,
      damping: 4, actualDecrease: 10, predictedDecrease: 10,
      ratio: 1, factor: 1 / 3,
    });
    const weak = updateRecoveryRegularization(8, 2, 8);
    assert.equal(weak.ratio, 0.25);
    assert.equal(weak.damping, 9);
    const missing = updateRecoveryRegularization(12, 10, null);
    assert.equal(missing.supported, false);
    assert.equal(missing.reason, "decrease-unsupported");
    assert.equal(missing.damping, 12);
    assert.throws(() => updateRecoveryRegularization(0, 10, 10), /positive previous damping/u);
  });
});
