import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

import { applyCaptureCanvasSize } from "./applyCaptureCanvasSize";

describe("applyCaptureCanvasSize", (): void => {
  test("pins the canvas CSS box to the capture's pixel size", (): void => {
    const canvas: AutoMovieViewerDisplay.IApplyCaptureCanvasSizeRequestCanvas = { style: { width: "", height: "" } };
    applyCaptureCanvasSize({ canvas, width: 640, height: 360 });
    assert.deepEqual(canvas.style, { width: "640px", height: "360px" });
  });

  test("leaves the canvas alone for nonpositive dimensions", (): void => {
    const canvas: AutoMovieViewerDisplay.IApplyCaptureCanvasSizeRequestCanvas = { style: { width: "640px", height: "360px" } };
    for (const [width, height] of [
      [0, 100],
      [100, -1],
      [0, 0],
    ] as const) {
      applyCaptureCanvasSize({ canvas, width, height });
      assert.deepEqual(canvas.style, { width: "640px", height: "360px" });
    }
  });
});
