import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { prepareHumanShapeBlend } from "./prepareHumanShapeBlend";

describe("prepareHumanShapeBlend", () => {
  test("linearly interpolates and extrapolates across the union of bones while returning isolated tuples", () => {
    const from: IAutoMovieMotionHumanPosture["joints"] = {
      spine: [10, -4, 0],
      leftHand: [20, 0, 8],
    };
    const to: IAutoMovieMotionHumanPosture["joints"] = {
      spine: [30, 12, 0],
      rightHand: [0, -16, 4],
    };
    const blend = prepareHumanShapeBlend(from, to);

    // Mutating the caller's record after preparation does not alter the bound snapshot.
    from.spine = [999, 999, 999];

    assert.deepEqual(blend(0), {
      spine: [10, -4, 0],
      leftHand: [20, 0, 8],
      rightHand: [0, 0, 0],
    });
    assert.deepEqual(blend(0.25), {
      spine: [15, 0, 0],
      leftHand: [15, 0, 6],
      rightHand: [0, -4, 1],
    });
    assert.deepEqual(blend(1.5), {
      spine: [40, 20, 0],
      leftHand: [-10, 0, -4],
      rightHand: [0, -24, 6],
    });
    assert.notEqual(blend(0.5).spine, blend(0.5).spine);
  });
});
