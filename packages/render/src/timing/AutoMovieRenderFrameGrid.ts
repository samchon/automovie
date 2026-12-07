

import { lastPresentationFrame } from "../internal/encoded-timing/lastPresentationFrame";
import { readPresentationFrameTime } from "../internal/encoded-timing/readPresentationFrameTime";
import { nearestPresentationFrame } from "../internal/encoded-timing/nearestPresentationFrame";

/** Shared presentation times for takes and preview controls. */
export namespace AutoMovieRenderFrameGrid {
  /** Reserve the first regular frame at or past the duration for the exact end. */
  export function last(duration: number, fps: number): number {
    return lastPresentationFrame(duration, fps);
  }

  /** Clamp the final preview frame to the exact duration. */
  export function time(frame: number, duration: number, fps: number): number {
    return readPresentationFrameTime(frame, duration, fps);
  }

  /** Use the closest regular frame until the exact end is reached. */
  export function nearest(
    seconds: number,
    duration: number,
    fps: number,
    last: number,
  ): number {
    return nearestPresentationFrame(seconds, duration, fps, last);
  }
}
