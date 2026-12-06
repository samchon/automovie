import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluateRecoveryMapProjectionChart } from "./evaluateRecoveryMapProjectionChart";

test("projects calibrated skew and scales the camera-coordinate gradient by inverse depth", (): void => {
  const intrinsic: readonly number[] = [8, 4, 3, 0, 12, 5, 0, 0, 1];

  // u = 8x/z + 4y/z + 3 and v = 12y/z + 5.
  assert.deepEqual(evaluateRecoveryMapProjectionChart([2, -1, 4], intrinsic), {
    pixel: [6, 2],
    gradient: [[2, 1, -0.75], [0, 3, 0.75]],
  });
  assert.deepEqual(evaluateRecoveryMapProjectionChart([4, -2, 8], intrinsic), {
    pixel: [6, 2],
    gradient: [[1, 0.5, -0.375], [0, 1.5, 0.375]],
  });
});
