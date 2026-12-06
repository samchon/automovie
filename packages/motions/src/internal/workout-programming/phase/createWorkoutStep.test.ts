import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createWorkoutHeldPoseStep } from "./createWorkoutHeldPoseStep";
import { createWorkoutStep } from "./createWorkoutStep";

const KEY: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 20,
  roll: 0,
  yaw: 0,
  lift: 0,
  joints: { spine: [10, 0, 0] },
};

describe("createWorkoutStep", () => {
  test("retains the authored cues and defaults to an immediate departure", (): void => {
    const step = createWorkoutStep(KEY, 0.45, "lower", "bottom");

    assert.equal(step.key, KEY);
    assert.deepEqual(step, {
      key: KEY,
      duration: 0.45,
      hold: 0,
      leave: "lower",
      event: "bottom",
    });
    assert.equal(createWorkoutStep(KEY, 0.45, "lower", "bottom", 0.25).hold, 0.25);
  });

  test("marks a held pose with its fixed reach cue pair", (): void => {
    const step = createWorkoutHeldPoseStep(KEY, 0.75, 12);

    assert.equal(step.key, KEY);
    assert.deepEqual(step, {
      key: KEY,
      duration: 0.75,
      hold: 12,
      held: true,
      leave: "reach",
      event: "reachEnd",
    });
  });
});
