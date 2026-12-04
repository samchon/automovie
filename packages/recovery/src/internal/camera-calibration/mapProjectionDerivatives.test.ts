import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createRecoveryMapTangent } from "./createRecoveryMapTangent";
import { differentiateRecoveryMapProjection } from "./differentiateRecoveryMapProjection";
import { differentiateRecoveryMapTangent } from "./differentiateRecoveryMapTangent";
import { projectRecoveryMapPoint } from "./projectRecoveryMapPoint";

describe("calibrated map projection derivatives", (): void => {
  const pose: IAutoMovieRecoveryMapPose = {
    rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    translation: [1, -1, 0],
  };
  const intrinsic: number[] = [8, 0, 3, 0, 12, -2, 0, 0, 1];

  test("differentiates the pinhole projection through separate rotation and translation coordinates", (): void => {
    // The camera point is (2, 1, 4). Rotation acts only on (1, 2, 4).
    assert.deepEqual(projectRecoveryMapPoint(pose, [1, 2, 4], intrinsic), {
      pixel: [7, 1],
      depth: 4,
      cameraJacobian: [[-2, 9, -4, 2, 0, -1], [-13.5, 0.75, 3, 0, 3, -0.75]],
      pointJacobian: [[2, 0, -1], [0, 3, -0.75]],
    });
    assert.equal(projectRecoveryMapPoint(pose, [1, 2, 0], intrinsic), null);
  });

  test("keeps only point derivatives for a fixed camera and returns the quotient Hessians", (): void => {
    // The two coordinates are 8(X+1)/Z + 3 and 12(Y-1)/Z - 2.
    assert.deepEqual(differentiateRecoveryMapProjection(pose, [1, 2, 4], intrinsic, []), {
      pixel: [7, 1],
      jacobian: [[2, 0, -1], [0, 3, -0.75]],
      hessians: [
        [[0, 0, -0.5], [0, 0, 0], [-0.5, 0, 0.5]],
        [[0, 0, 0], [0, 0, -0.75], [0, -0.75, 0.375]],
      ],
    });
    assert.equal(differentiateRecoveryMapProjection(pose, [1, 2, -1], intrinsic, []), null);
    assert.throws(
      () => differentiateRecoveryMapProjection(pose, [1, 2, 4], intrinsic, [[1, 0, 0]]),
      /owned local chart/u,
    );
  });

  test("takes tangent directions orthogonal to the seed and removes the radial derivative", (): void => {
    assert.deepEqual(createRecoveryMapTangent([1, 0, 0]), [[0, 1, 0], [0, 0, 1]]);
    assert.throws(() => createRecoveryMapTangent([2, 0, 0]), /unit seed translation/u);
    assert.deepEqual(
      differentiateRecoveryMapTangent([1, 0, 0], [[2, 3, 4], [-1, -2, 3]]),
      [[0, 3, 4], [0, -2, 3]],
    );
    assert.equal(differentiateRecoveryMapTangent([0, 0, 0], [[0, 1, 0], [0, 0, 1]]), null);
  });
});
