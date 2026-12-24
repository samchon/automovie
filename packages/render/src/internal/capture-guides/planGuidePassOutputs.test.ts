import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGuidePassOutput } from "@automovie/interface";

import { planGuidePassOutputs } from "./planGuidePassOutputs";

describe("guide pass output plan", () => {
  test("names each distinct pass from its first through its last frame", () => {
    const expected: readonly IAutoMovieGuidePassOutput[] = [
      {
        pass: "depth",
        firstFrame: "frames/frame_0.depth.png",
        lastFrame: "frames/frame_9.depth.png",
        inputPattern: "frames/frame_%01d.depth.png",
      },
      {
        pass: "beauty",
        firstFrame: "frames/frame_0.png",
        lastFrame: "frames/frame_9.png",
        inputPattern: "frames/frame_%01d.png",
      },
    ];
    assert.deepEqual(
      planGuidePassOutputs({ frameDir: "frames", frameCount: 10, passes: ["depth", "beauty", "depth"] }),
      expected,
    );
    assert.deepEqual(planGuidePassOutputs({ frameDir: "frames", frameCount: 1, passes: [] }), []);
    assert.equal(
      planGuidePassOutputs({
        frameDir: "frames", frameCount: 1, passes: ["speed"],
        offered: [{ id: "speed", label: "Speed", description: "Speed of each part.", colors: false, parameters: [] }],
      })[0]?.firstFrame,
      "frames/frame_0.speed.png",
    );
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
