import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readWorkoutStraightStanceAngle } from "./readWorkoutStraightStanceAngle";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const RADIAN: number = Math.PI / 180;

describe("readWorkoutStraightStanceAngle", () => {
  test("leans the straight leg to the bent leg's hip height", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const thigh: number = body.measure.thigh;
    const shank: number = body.measure.shank;
    for (const bent of [0, 20, 45, 70, 90]) {
      const lean: number = readWorkoutStraightStanceAngle(body, bent);
      assert.ok(
        Math.abs(
          (thigh + shank) * Math.cos(lean * RADIAN) -
            (thigh * Math.cos(bent * RADIAN) + shank),
        ) < 1e-12,
        `bent ${bent}`,
      );
    }
  });

  test("leans more as the thigh bends further", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    assert.ok(Math.abs(readWorkoutStraightStanceAngle(body, 0)) < 1e-6);
    let previous: number = 0;
    for (const bent of [15, 30, 60, 90]) {
      const lean: number = readWorkoutStraightStanceAngle(body, bent);
      assert.ok(lean > previous && lean < bent, `bent ${bent}`);
      previous = lean;
    }
  });
});
