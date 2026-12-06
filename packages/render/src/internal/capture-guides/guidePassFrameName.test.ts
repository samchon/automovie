import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { guidePassFrameName } from "./guidePassFrameName";

describe("guidePassFrameName", (): void => {
  test("names a beauty frame with the plain extension and a guide frame with its pass", (): void => {
    assert.equal(guidePassFrameName(3, "beauty"), "frame_00003.png");
    assert.equal(guidePassFrameName(3, "normal"), "frame_00003.normal.png");
  });

  test("forwards the extension and pad width", (): void => {
    assert.equal(guidePassFrameName(12, "depth", "exr", 4), "frame_0012.depth.exr");
  });
});
