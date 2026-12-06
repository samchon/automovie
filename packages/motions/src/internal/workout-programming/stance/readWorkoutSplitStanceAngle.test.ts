import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readWorkoutSplitStanceAngle } from "./readWorkoutSplitStanceAngle";
import { readWorkoutStraightStanceAngle } from "./readWorkoutStraightStanceAngle";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const RADIAN: number = Math.PI / 180;

describe("readWorkoutSplitStanceAngle", () => {
  test("keeps the hip at the straight back leg's height over an upright shank", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const thigh: number = body.measure.thigh;
    const shank: number = body.measure.shank;
    for (const back of [0, 5, 15, 25, 35]) {
      const front: number = readWorkoutSplitStanceAngle(body, back);
      assert.ok(
        Math.abs(
          (thigh + shank) * Math.cos(back * RADIAN) -
            (thigh * Math.cos(front * RADIAN) + shank),
        ) < 1e-12,
        `back ${back}`,
      );
    }
  });

  test("is undone by the straight-leg reading", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    for (const back of [5, 15, 25, 35])
      assert.ok(
        Math.abs(
          readWorkoutStraightStanceAngle(
            body,
            readWorkoutSplitStanceAngle(body, back),
          ) - back,
        ) < 1e-9,
        `back ${back}`,
      );
  });

  test("bends nothing under a vertical back leg and clamps at a level thigh", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    assert.ok(Math.abs(readWorkoutSplitStanceAngle(body, 0)) < 1e-6);
    // A back leg so steep that the hip falls below the knee's upright shank.
    assert.ok(Math.abs(readWorkoutSplitStanceAngle(body, 89) - 90) < 1e-12);
  });
});
