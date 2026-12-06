import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stepRecoveryMapPose } from "./stepRecoveryMapPose";

describe("stepRecoveryMapPose", (): void => {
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

  test("applies a left rotation and additive translation to a world pose", (): void => {
    const pose: IAutoMovieRecoveryMapPose = { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [0, 0, 0] };
    const stepped: IAutoMovieRecoveryMapPose = stepRecoveryMapPose(pose, [0, 0, Math.PI / 2, 1, 2, 3]);
    const expected: number[] = [0, -1, 0, 1, 0, 0, 0, 0, 1];
    assert.ok(stepped.rotation.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= 1e-12), "a quarter turn about z");
    assert.deepEqual(stepped.translation, [1, 2, 3], "the translation");
  });
});
