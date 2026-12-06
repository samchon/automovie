import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { projectRecoveryMapPoint } from "./projectRecoveryMapPoint";

describe("projectRecoveryMapPoint", (): void => {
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
  });

  test("returns null for a point on the camera plane", (): void => {
    assert.equal(projectRecoveryMapPoint(pose, [1, 2, 0], intrinsic), null);
  });

  test("projects a point and differentiates camera and world coordinates", (): void => {
    const calibration: number[] = [100, 0, 50, 0, 200, 60, 0, 0, 1];
    const identity: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    // The camera point is (1, 2, 2), so the pixel is (50 + 100/2, 60 + 400/2).
    const projection = projectRecoveryMapPoint({ rotation: identity, translation: [0, 0, 2] }, [1, 2, 0], calibration);
    assert.ok(projection !== null, "a projection exists");
    function close(actual: readonly number[], expected: number[]): boolean {
      return actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= 1e-12);
    }
    assert.ok(close(projection.pixel, [100, 260]), "the pixel");
    assert.equal(projection.depth, 2, "the depth");
    assert.ok(close(projection.pointJacobian[0]!, [50, 0, -25]) && close(projection.pointJacobian[1]!, [0, 100, -100]), "the point rows");
    assert.ok(
      close(projection.cameraJacobian[0]!, [-50, 25, -100, 50, 0, -25]) &&
        close(projection.cameraJacobian[1]!, [-200, 100, 100, 0, 100, -100]),
      "the camera rows",
    );
    assert.equal(projectRecoveryMapPoint({ rotation: identity, translation: [0, 0, -1] }, [0, 0, 0], calibration), null, "behind the camera");
  });

  test("refuses nonrepresentable derivatives and camera coordinates before publishing results", (): void => {
    const calibration: number[] = [100, 0, 50, 0, 200, 60, 0, 0, 1];
    const identity: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    assert.throws(
      () =>
        projectRecoveryMapPoint(
          { rotation: identity, translation: [0, 0, 2] },
          [1, 2, 0],
          [Number.MAX_VALUE, Number.MAX_VALUE, ...calibration.slice(2)],
        ),
      { message: "camera-map: nonrepresentable projection derivative" },
    );
    assert.throws(
      () => projectRecoveryMapPoint({ rotation: identity, translation: [Number.MAX_VALUE, 0, 2] }, [Number.MAX_VALUE, 2, 0], calibration),
      { message: "camera-map: nonrepresentable camera coordinates" },
    );
  });
});
