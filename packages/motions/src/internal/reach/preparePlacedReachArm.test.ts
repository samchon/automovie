import type { IAutoMovieMotionHumanPreparedJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparedCurve } from "../test/motions/preparedCurve";
import { preparedMotion } from "../test/motions/preparedMotion";
import { preparePlacedReachArm } from "./preparePlacedReachArm";

test("a fixed wrist keeps the other arm clear only while the base drives it", () => {
  const joint: IAutoMovieMotionHumanPreparedJoint = {
    type: "joint",
    bone: "leftLowerArm",
    start: 0.25,
    end: 0.75,
    blend: "replace",
    angles: preparedCurve.held(60, 0, 0),
  };
  const placed: ReturnType<typeof preparePlacedReachArm> = preparePlacedReachArm({
    beneath: [preparedMotion.part({ tracks: [
      { ...joint, start: 0, driven: false },
      { ...joint, end: 1, mask: preparedCurve.held(0) },
      { ...joint, end: 1, bone: "rightUpperArm" },
      joint,
    ] })],
  }, "right");
  assert.deepEqual(placed(0.75), []);
  assert.deepEqual(placed(0.25), ["left"]);
  assert.deepEqual(placed(0), []);
});
