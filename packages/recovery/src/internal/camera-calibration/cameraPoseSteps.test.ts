import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { rotateRecoveryCameraFrame } from "./rotateRecoveryCameraFrame";
import { stepRecoveryMapPose } from "./stepRecoveryMapPose";
import { stepRecoveryMapSeedPose } from "./stepRecoveryMapSeedPose";
import { stepRecoveryRelativePose } from "./stepRecoveryRelativePose";

describe("camera pose updates", (): void => {
  test("left-multiplies an already rotated frame in row-major order", (): void => {
    const halfTurnAboutX: number[] = [1, 0, 0, 0, -1, 0, 0, 0, -1];
    const updated: number[] = rotateRecoveryCameraFrame(halfTurnAboutX, [0, 0, Math.PI / 2]);
    // The camera's X column turns to Y and its negative Y column turns to X.
    const expected: number[] = [0, 1, 0, 1, 0, 0, 0, 0, -1];
    assert.ok(updated.every((value, at) => Math.abs(value - expected[at]!) <= 1e-14));
    assert.deepEqual(halfTurnAboutX, [1, 0, 0, 0, -1, 0, 0, 0, -1]);
  });

  test("adds an unconstrained map translation and leaves the input pose unchanged", (): void => {
    const pose: IAutoMovieRecoveryMapPose = {
      rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [1, 2, 3],
    };
    const updated: IAutoMovieRecoveryMapPose = stepRecoveryMapPose(pose, [0, 0, 0, 3, -2, 1]);
    assert.deepEqual(updated.rotation, [1, 0, 0, 0, 1, 0, 0, 0, 1]);
    assert.deepEqual(updated.translation, [4, 0, 4]);
    assert.deepEqual(pose.translation, [1, 2, 3]);
    assert.throws(() => stepRecoveryMapPose(pose, [0, 0, 0, 0, 0]), /six-coordinate/u);
  });

  test("retracts two translation coordinates to a unit relative baseline", (): void => {
    const seed: IAutoMovieRecoveryMapPose = {
      rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [1, 0, 0],
    };
    const tangent: [number, number, number][] = [[0, 1, 0], [0, 0, 1]];
    const step: number[] = [0, 0, 0, 2, 2];
    // Vector [1, 2, 2] has length three.
    const expected: number[] = [1 / 3, 2 / 3, 2 / 3];
    assert.deepEqual(stepRecoveryRelativePose(seed, tangent, step).translation, expected);
    const map: IAutoMovieRecoveryMapPose = stepRecoveryMapSeedPose(seed, tangent, step);
    assert.ok(map.translation.every((value, at) => Math.abs(value - expected[at]!) <= 1e-14));
    assert.deepEqual(seed.translation, [1, 0, 0]);
    assert.throws(
      () => stepRecoveryMapSeedPose({ ...seed, translation: [2, 0, 0] }, tangent, step),
      /unit seed translation/u,
    );
    assert.throws(
      () => stepRecoveryRelativePose(seed, [], step),
      /five-coordinate step/u,
    );
  });
});
