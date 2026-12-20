import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanHandFrame } from "./AutoMovieMotionHumanHandFrame";

test("handFrame names canonical sites and requests world frames without reading a pose", (): void => {
  assert.equal(AutoMovieMotionHumanHandFrame.site("right", "palm"), "palmRight");
  assert.equal(AutoMovieMotionHumanHandFrame.site("left", "indexTip"), "indexTipLeft");
  assert.deepEqual(AutoMovieMotionHumanHandFrame.prepareAt("actor", "right", "palm"), {
    type: "site",
    performer: "actor",
    path: ["palmRight"],
  });
  assert.deepEqual(AutoMovieMotionHumanHandFrame.prepareAt("actor", "left", "grip"), {
    type: "site",
    performer: "actor",
    path: ["gripLeft"],
  });
});
