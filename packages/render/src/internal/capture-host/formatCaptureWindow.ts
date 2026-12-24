import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

/** The text that `parseCaptureWindow` reads as this window. */
export function formatCaptureWindow(
  window: IAutoMovieCapturePlanRequest["window"],
): string {
  return typeof window === "number" ? String(window) : `${window.seconds}s`;
}
