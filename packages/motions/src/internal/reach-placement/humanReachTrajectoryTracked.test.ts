import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { humanReachTrajectoryTracked } from "./humanReachTrajectoryTracked";

describe("humanReachTrajectoryTracked", () => {
  /**
   * A patch centred on a person target rides that subject's moving body, so
   * it is read at every second, as a patch centred on the region's site is.
   */
  test("tracks a patch centred on a person target", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const target: IAutoMovieMotionFrameTarget = {
      type: "surfacePatch",
      of: {
        kind: "person",
        subject: "b",
        region: "abdomen",
        tangent: { up: 0.03, out: 0.04 },
      },
      placement: { type: "offset", up: 0, out: 0 },
    };
    assert.equal(
      humanReachTrajectoryTracked(
        motionActionContext(body, {}, { subject: "a" }),
        target,
      ),
      true,
    );
  });
});
