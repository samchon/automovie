import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareWorkoutSpans } from "./prepareWorkoutSpans";

const STANDING: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  lift: 0,
  joints: {},
};
const DEEP: IAutoMovieMotionHumanExerciseKey.IKey = {
  ...STANDING,
  joints: { leftLowerLeg: [32, 0, 0] },
};

describe("prepareWorkoutSpans", () => {
  test("numbers authored transitions and overrides only the marked hold", (): void => {
    const planned = prepareWorkoutSpans({
      kind: { alternate: false, enter: 0.4 },
      route: [
        { key: STANDING, duration: 0.35, hold: 0.1, leave: "rise", event: "tall" },
        { key: DEEP, duration: 0.3, hold: 0.2, held: true, leave: "lower", event: "deep" },
      ],
      reps: 1,
      stay: false,
      hold: 1.25,
      stood: STANDING,
      setup: 0.15,
      relax: 0.5,
    });

    assert.deepEqual(planned.phases, [
      { name: "enter", duration: 0.15 },
      { name: "lower1", duration: 0.3 },
      { name: "deep1", duration: 1.25 },
      { name: "rise1", duration: 0.35 },
      { name: "tall1", duration: 0.1 },
      { name: "release", duration: 0.4 },
      { name: "relax", duration: 0.5 },
    ]);
    assert.deepEqual(planned.held, ["deep1"]);
    assert.deepEqual(planned.spans[1], {
      from: "lower1",
      a: STANDING,
      b: DEEP,
    });
    assert.equal(planned.spans[2]?.a, DEEP);
    assert.equal(planned.spans[2]?.b, DEEP);
  });
});
