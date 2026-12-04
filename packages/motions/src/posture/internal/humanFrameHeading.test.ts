import { assert, describe, it } from "../../../../../test/src/support/unit";
import { humanFrameHeading } from "../../internal/reference-frames/humanFrameHeading";

describe("world frame heading", () => {
  it("keeps the sign of a quarter turn about the world vertical", () => {
    for (const sign of [1, -1]) {
      const heading = humanFrameHeading({
        x: 0,
        y: sign * Math.SQRT1_2,
        z: 0,
        w: Math.SQRT1_2,
      });
      assert.ok(Math.abs(heading - sign * 90) < 1e-10);
    }
  });

  it("reads the level direction when the frame pitches forward", () => {
    const heading = humanFrameHeading({
      x: Math.sin(Math.PI / 8),
      y: 0,
      z: 0,
      w: Math.cos(Math.PI / 8),
    });
    assert.equal(heading, 0);
  });
});
