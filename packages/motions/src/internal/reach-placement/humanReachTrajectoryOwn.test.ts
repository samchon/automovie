import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { humanReachTrajectoryOwn } from "./humanReachTrajectoryOwn";

describe("humanReachTrajectoryOwn", () => {
  /**
   * A patch centred on a person target on the performer's own body rides the
   * region's bone, as a patch centred on the region's site does; on another
   * subject it rides none of the performer's bones.
   */
  test("gives the region's bone of a person centre on the performer", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const patch = (subject: string): IAutoMovieMotionFrameTarget => ({
      type: "surfacePatch",
      of: {
        kind: "person",
        subject,
        region: "abdomen",
        tangent: { up: 0.03, out: 0.04 },
      },
      placement: { type: "offset", up: 0, out: 0 },
    });
    const context = motionActionContext(body, {}, { subject: "a" });
    assert.equal(
      humanReachTrajectoryOwn(context, patch("a")),
      body.surfaces.regions.abdomen.bone,
    );
    assert.equal(humanReachTrajectoryOwn(context, patch("b")), undefined);
  });
});
