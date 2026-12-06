import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { projectRecoveryPlanePoint } from "./projectRecoveryPlanePoint";

describe("projectRecoveryPlanePoint", (): void => {
  test("measures a point relative to the cut origin in the declared axis order", (): void => {
    assert.deepEqual(
      projectRecoveryPlanePoint(
        { origin: [5, 7, 11], n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
        [10, 3, 16],
      ),
      [-4, 5],
    );
  });

  test("drops the offset along the normal", (): void => {
    assert.deepEqual(
      projectRecoveryPlanePoint(
        { origin: [1, 1, 0], n: [0, 0, 1], u: [0, -1, 0], v: [1, 0, 0] },
        [3, 0, 5],
      ),
      [1, 2],
    );
  });
});
