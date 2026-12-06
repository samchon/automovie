import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { standingWorkoutPitched } from "./standingWorkoutPitched";

describe("standingWorkoutPitched", () => {
  test("pitches the key alone and flexes the neck by the given degrees", () => {
    const key: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutPitched(
      30,
      -12,
      { spine: [10, 0, 0] },
    );
    assert.deepEqual(
      [key.yaw, key.pitch, key.roll, key.lift],
      [0, 30, 0, 0],
    );
    assert.deepEqual(key.joints, { neck: [-12, 0, 0], spine: [10, 0, 0] });
  });

  test("lets an authored neck joint override the neck flexion", () => {
    const key: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutPitched(
      30,
      -12,
      { neck: [5, 4, 3] },
    );
    assert.deepEqual(key.joints, { neck: [5, 4, 3] });
  });
});
