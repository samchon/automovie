import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { humanReachEntityOf } from "./humanReachEntityOf";

describe("humanReachEntityOf", () => {
  /**
   * A patch centred on a person target lies on that subject's body, so it
   * names the subject, as a patch centred on the region's site does.
   */
  test("names the subject of a patch centred on a person target", async () => {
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
      humanReachEntityOf(motionActionContext(body, {}, { subject: "a" }), target),
      "b",
    );
  });
});
