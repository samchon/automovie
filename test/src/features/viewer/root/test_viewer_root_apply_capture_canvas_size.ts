import { test_viewer_root_apply_capture_canvas_size as verify } from "../../../../../packages/viewer/src/display/test_viewer_root_apply_capture_canvas_size.test";

/**
 * `AutoMovieViewerDisplay.applyCaptureCanvasSize` sets a capture canvas's CSS size.
 *
 * Scenarios:
 *
 * 1. 640 by 360 sets `640px` and `360px`.
 * 2. A zero or negative dimension leaves both styles as they were.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Writes CSS dimensions for a valid capture size and preserves both styles on invalid dimensions.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the canvas-size function on a typed style port with 640 × 360 followed by zero and negative controls.
 * @evidence contracts/development/testing.md#independent-expectations The exact CSS pixel strings give the successful state, and the same two strings must remain after each invalid input.
 */
export function test_viewer_root_apply_capture_canvas_size(): void {
  verify();
}
