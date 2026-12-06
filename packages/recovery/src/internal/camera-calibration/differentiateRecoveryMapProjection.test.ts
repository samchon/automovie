import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { differentiateRecoveryMapProjection } from "./differentiateRecoveryMapProjection";

describe("differentiateRecoveryMapProjection", (): void => {
  const pose: IAutoMovieRecoveryMapPose = {
    rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    translation: [1, -1, 0],
  };
  const intrinsic: number[] = [8, 0, 3, 0, 12, -2, 0, 0, 1];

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
  });

  test("returns null behind the camera and refuses a foreign local chart", (): void => {
    assert.equal(differentiateRecoveryMapProjection(pose, [1, 2, -1], intrinsic, []), null);
    assert.throws(
      () => differentiateRecoveryMapProjection(pose, [1, 2, 4], intrinsic, [[1, 0, 0]]),
      /owned local chart/u,
    );
  });
});
