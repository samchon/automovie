import type { IAutoMovieGuidePassOutput } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planGuidePassOutputs } from "./planGuidePassOutputs";

describe("guide pass output plan", () => {
  test("names each distinct pass from its first through its last frame", () => {
    const expected: readonly IAutoMovieGuidePassOutput[] = [
      {
        pass: "depth",
        firstFrame: "frames/frame_00000.depth.png",
        lastFrame: "frames/frame_00009.depth.png",
        inputPattern: "frames/frame_%05d.depth.png",
      },
      {
        pass: "beauty",
        firstFrame: "frames/frame_00000.png",
        lastFrame: "frames/frame_00009.png",
        inputPattern: "frames/frame_%05d.png",
      },
    ];
    assert.deepEqual(
      planGuidePassOutputs({ frameDir: "frames", frameCount: 10, passes: ["depth", "beauty", "depth"] }),
      expected,
    );
    assert.deepEqual(planGuidePassOutputs({ frameDir: "frames", frameCount: 1, passes: [] }), []);
  });

  test("refuses an empty frame range or unknown pass", () => {
    assert.throws(
      () => planGuidePassOutputs({ frameDir: "frames", frameCount: 0, passes: [] }),
      /frameCount must be a positive integer/u,
    );
    assert.throws(
      () => planGuidePassOutputs({ frameDir: "frames", frameCount: 1, passes: ["sketch"] }),
      /unknown guide pass "sketch"/u,
    );
  });
});
