import { AutoMovieRenderMedia } from "@automovie/render";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("media frame names", () => {
  test("pads the index and accepts an alternate extension and width", () => {
    assert.equal(AutoMovieRenderMedia.frameName(42), "frame_00042.png");
    assert.equal(AutoMovieRenderMedia.frameName(7, "jpg", 3), "frame_007.jpg");
  });

  test("tags non-beauty passes before the extension", () => {
    assert.equal(AutoMovieRenderMedia.guidePassFrameName(42, "beauty"), "frame_00042.png");
    assert.equal(AutoMovieRenderMedia.guidePassFrameName(42, "depth"), "frame_00042.depth.png");
    assert.equal(AutoMovieRenderMedia.guidePassFrameName(7, "mask", "jpg", 3), "frame_007.mask.jpg");
  });
});
