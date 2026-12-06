import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { baseName } from "./baseName";

describe("baseName", (): void => {
  test("returns the segment after the final forward slash", (): void => {
    assert.equal(baseName("out/frames/frame_00001.png"), "frame_00001.png");
  });

  test("returns the segment after the final backslash", (): void => {
    assert.equal(baseName("out\\frames\\frame_00001.png"), "frame_00001.png");
    assert.equal(baseName("out/frames\\clip.mp4"), "clip.mp4");
  });

  test("returns a path without a separator unchanged and a trailing separator as empty", (): void => {
    assert.equal(baseName("clip.mp4"), "clip.mp4");
    assert.equal(baseName("out/"), "");
  });
});
