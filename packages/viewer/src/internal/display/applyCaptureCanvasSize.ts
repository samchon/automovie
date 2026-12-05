import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

/**
 * Pin the canvas CSS box to a capture's pixel size; a nonpositive extent leaves
 * the canvas as it is.
 *
 * @param request Canvas and requested capture width and height in CSS pixels.
 */
export function applyCaptureCanvasSize(
  request: AutoMovieViewerDisplay.IApplyCaptureCanvasSizeRequest,
): void {
  if (request.width <= 0 || request.height <= 0) return;
  request.canvas.style.width = `${request.width}px`;
  request.canvas.style.height = `${request.height}px`;
}
