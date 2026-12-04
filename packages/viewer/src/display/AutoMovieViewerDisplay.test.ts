import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";
import { AutoMovieViewerDisplay } from "../index";

test("sets the capture canvas size and leaves it alone for nonpositive dimensions", (): void => {
  const canvas: AutoMovieViewerDisplay.IApplyCaptureCanvasSizeRequestCanvas = {
    style: { width: "", height: "" },
  };
  for (const [width, height] of [
    [640, 360],
    [0, 100],
    [100, -1],
  ] as const) {
    AutoMovieViewerDisplay.applyCaptureCanvasSize({ canvas, width, height });
    assert.deepEqual(canvas.style, { width: "640px", height: "360px" });
  }
});
