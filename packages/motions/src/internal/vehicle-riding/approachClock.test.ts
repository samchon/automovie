import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { approachClock } from "./approachClock";

describe("vehicle-riding/approachClock", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});

  test("sequences fixed approach and named ride cue on the clock", () => {
    const phases = approachClock(context, 0.4, 2.0, "ride");
    assert.ok(Math.abs(phases.time("approach") - 0) < 1e-12);
    assert.ok(Math.abs(phases.time("ride") - 0.4) < 1e-12);
    assert.ok(Math.abs(phases.end - 2.4) < 1e-12);
  });

  test("refuses non-positive approach or duration on their respective axes", () => {
    assert.throws(
      () => approachClock(context, 0, 1, "ride"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "approach",
    );
    assert.throws(
      () => approachClock(context, 0.5, -1, "ride"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "duration",
    );
  });
});
