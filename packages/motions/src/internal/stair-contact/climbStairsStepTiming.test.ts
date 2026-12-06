import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { WALK_ROOT_REFERENCE_HIP } from "../locomotion/WALK_ROOT_REFERENCE_HIP";
import { climbStairsStepTiming } from "./climbStairsStepTiming";

describe("climbStairsStepTiming", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // 90 steps/min = 2/3 s per step at reference hip height, scaled by sqrt(hip / ref).
  const expectedPeriod: number =
    (60 / 90) * Math.sqrt(body.measure.hipHeight / WALK_ROOT_REFERENCE_HIP);

  test("computes count + 1 steps for stepOverStep and 2 * count for stepByStep on the similarity-scaled period", () => {
    const over = climbStairsStepTiming(body, { count: 4, pattern: "stepOverStep" });
    assert.equal(over.steps, 5);
    assert.ok(Math.abs(over.period - expectedPeriod) < 1e-12);

    const byStep = climbStairsStepTiming(body, { count: 4, pattern: "stepByStep" });
    assert.equal(byStep.steps, 8);
    assert.ok(Math.abs(byStep.period - expectedPeriod) < 1e-12);
  });

  test("refuses non-integer or non-positive tread counts on the count axis", () => {
    for (const bad of [0, -2, 2.5]) {
      assert.throws(
        () => climbStairsStepTiming(body, { count: bad, pattern: "stepOverStep" }),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.axis === "count" &&
          error.value === bad,
      );
    }
  });
});
