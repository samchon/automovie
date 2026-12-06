import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { guidePassFramePattern } from "./guidePassFramePattern";

test("adds the guide pass suffix only for tagged sequences", () => {
  assert.equal(guidePassFramePattern("beauty"), "frame_%05d.png");
  assert.equal(guidePassFramePattern("mask", "webp", 3), "frame_%03d.mask.webp");
});
