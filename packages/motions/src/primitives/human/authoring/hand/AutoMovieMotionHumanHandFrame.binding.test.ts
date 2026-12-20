import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanHandFrame } from "./AutoMovieMotionHumanHandFrame";

test("a hand request selects only the named anatomical region or socket", () => {
  assert.deepEqual(AutoMovieMotionHumanHandFrame.prepareAt("actor", "right", "palm"), {
    type: "site", performer: "actor", path: ["palmRight"],
  });
  assert.equal(AutoMovieMotionHumanHandFrame.site("left", "grip"), "gripLeft");
  assert.equal(AutoMovieMotionHumanHandFrame.site("right", "indexPad"), "indexPadRight");
  assert.equal(AutoMovieMotionHumanHandFrame.site("left", "indexTip"), "indexTipLeft");
  assert.equal(AutoMovieMotionHumanHandFrame.site("right", "handBack"), "handBackRight");
});
