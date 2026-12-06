import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { differentiateRecoveryMapTangent } from "./differentiateRecoveryMapTangent";

describe("differentiateRecoveryMapTangent", (): void => {
  test("removes the radial derivative", (): void => {
    assert.deepEqual(
      differentiateRecoveryMapTangent([1, 0, 0], [[2, 3, 4], [-1, -2, 3]]),
      [[0, 3, 4], [0, -2, 3]],
    );
  });

  test("removes only the component parallel to a nonunit translation", (): void => {
    // The z component is the only component parallel to the authored translation.
    assert.deepEqual(differentiateRecoveryMapTangent([0, 0, 2], [[1, 0, 1], [0, 1, 0]]), [[1, 0, 0], [0, 1, 0]]);
  });

  test("returns null for a zero seed and refuses a one-row tangent", (): void => {
    assert.equal(differentiateRecoveryMapTangent([0, 0, 0], [[0, 1, 0], [0, 0, 1]]), null);
    assert.equal(differentiateRecoveryMapTangent([0, 0, 0], [[1, 0, 0], [0, 1, 0]]), null);
    assert.throws(() => differentiateRecoveryMapTangent([0, 0, 1], [[1, 0, 0]]));
  });
});
