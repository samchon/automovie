import { AutoMovieRenderMedia } from "@automovie/render";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { framePattern } from "./framePattern";

test("uses the same width and extension as the numbered frame names", () => {
  assert.equal(framePattern(), "frame_%05d.png");
  assert.equal(framePattern("webp", 3), "frame_%03d.webp");
  assert.equal(framePattern().replace("%05d", "00007"), "frame_00007.png");
  assert.equal(AutoMovieRenderMedia.frameName(7), "frame_00007.png");
  assert.equal(framePattern("webp", 3).replace("%03d", "007"), "frame_007.webp");
  assert.equal(AutoMovieRenderMedia.frameName(7, "webp", 3), "frame_007.webp");
});
