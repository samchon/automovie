import assert from "node:assert/strict";
import { test } from "vitest";
import { guidePassFramePattern } from "./guidePassFramePattern";

test("adds the guide pass suffix only for tagged sequences", () => {
  assert.equal(guidePassFramePattern("beauty"), "frame_%05d.png");
  assert.equal(guidePassFramePattern("mask", "webp", 3), "frame_%03d.mask.webp");
});
