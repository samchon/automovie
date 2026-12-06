import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { linearizeRecoveryPoseResiduals } from "./linearizeRecoveryPoseResiduals";

describe("linearizeRecoveryPoseResiduals", (): void => {
  const F: number[] = [0, 0, 0, 0, 0, -1, 0, 1, 0];
  const zero: number[] = new Array<number>(9).fill(0);
  const e33: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 1];
  const model = { matrix: F, derivatives: [F, e33, zero, zero, zero], tangent: [] };

  test("linearizes paired Sampson residuals along all five pose directions", (): void => {
    const linear = linearizeRecoveryPoseResiduals(model, [[0, 0]], [[0, 1]]);
    assert.ok(Math.abs(linear.residuals[0]! + 1 / Math.SQRT2) <= 1e-12, "the residual");
    const row: number[] = linear.jacobian[0]!;
    assert.ok(Math.abs(row[0]!) <= 1e-12, "the scale derivative");
    assert.ok(Math.abs(row[1]! - 1 / Math.SQRT2) <= 1e-12, "the E33 derivative");
    assert.ok([2, 3, 4].every((at: number): boolean => Math.abs(row[at]!) <= 1e-12), "the zero derivatives");
  });

  test("refuses unpaired points and four derivatives", (): void => {
    assert.throws(() => linearizeRecoveryPoseResiduals(model, [[0, 0]], []), "unpaired points");
    assert.throws(() => linearizeRecoveryPoseResiduals({ ...model, derivatives: [F, e33, zero, zero] }, [[0, 0]], [[0, 1]]), "four derivatives");
  });
});
