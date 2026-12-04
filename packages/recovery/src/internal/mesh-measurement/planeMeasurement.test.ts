import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createRecoveryPlaneFrame } from "./createRecoveryPlaneFrame";
import { measureRecoveryDistance } from "./measureRecoveryDistance";
import { projectRecoveryPlanePoint } from "./projectRecoveryPlanePoint";

describe("cutting plane measurements", (): void => {
  test("creates a right-handed normalized plane from a tilted reference", (): void => {
    assert.deepEqual(
      createRecoveryPlaneFrame([5, 7, 11], [0, 0, 4], [0, 2, 6]),
      { origin: [5, 7, 11], n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
    );
    assert.throws(
      () => createRecoveryPlaneFrame([0, 0, 0], [0, 0, 0], [0, 1, 0]),
      /normal is zero/u,
    );
    assert.throws(
      () => createRecoveryPlaneFrame([0, 0, 0], [0, 0, 1], [0, 0, -2]),
      /reference is parallel/u,
    );
  });

  test("measures a point relative to the cut origin in the declared axis order", (): void => {
    assert.deepEqual(
      projectRecoveryPlanePoint(
        { origin: [5, 7, 11], n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
        [10, 3, 16],
      ),
      [-4, 5],
    );
    assert.equal(measureRecoveryDistance([5, 7, 11], [5, 4, 15]), 5);
  });
});
