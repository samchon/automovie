import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IStandingWorkoutRow } from "./IStandingWorkoutRow";
import type { StandingWorkoutStep } from "./StandingWorkoutStep";
import { standingWorkoutPair } from "./standingWorkoutPair";

const FIRST: IAutoMovieMotionHumanExerciseKey.IKey = {
  yaw: 0,
  pitch: 0,
  roll: 0,
  lift: 0,
  joints: {},
};
const TRAVEL: StandingWorkoutStep = {
  leave: "down",
  arrive: "bottom",
  seconds: 0.8,
  key: { ...FIRST, pitch: 40 },
};
const BACK: Omit<StandingWorkoutStep, "key"> = {
  leave: "up",
  arrive: "top",
  seconds: 0.6,
  hold: 0.2,
};

describe("standingWorkoutPair", () => {
  test("travels out and returns to the very first key", () => {
    const row: IStandingWorkoutRow = standingWorkoutPair(0.5, 8, FIRST, TRAVEL, BACK);
    assert.equal(row.approach, 0.5);
    assert.equal(row.count, 8);
    assert.equal(row.first, FIRST);
    assert.equal(row.steps.length, 2);
    assert.equal(row.steps[0], TRAVEL);
    assert.deepEqual(row.steps[1], { ...BACK, key: FIRST });
    assert.equal(row.steps[1]!.key, FIRST);
  });

  test("states the planted feet only when given", () => {
    assert.equal(
      "feet" in standingWorkoutPair(0.5, 8, FIRST, TRAVEL, BACK),
      false,
    );
    assert.deepEqual(
      standingWorkoutPair(0.5, 8, FIRST, TRAVEL, BACK, ["left"]).feet,
      ["left"],
    );
  });
});
