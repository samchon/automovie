import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frameName } from "./frameName";

describe("frameName", (): void => {
  test("zero-pads the index to five digits with a png extension by default", (): void => {
    assert.equal(frameName(0), "frame_00000.png");
    assert.equal(frameName(42), "frame_00042.png");
  });

  test("uses the given extension and pad width, and never truncates a longer index", (): void => {
    assert.equal(frameName(7, "depth.exr", 3), "frame_007.depth.exr");
    assert.equal(frameName(123456, "png", 3), "frame_123456.png");
  });
});
