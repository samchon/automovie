import { withFrameGrid } from "./withFrameGrid";

/** Only the exact endpoint can select the last, potentially irregular frame. */
export function nearestPresentationFrame(
  seconds: number,
  duration: number,
  fps: number,
  last: number,
): number {
  return seconds >= duration
    ? last
    : Math.min(
        last - 1,
        withFrameGrid(fps, (grid) => grid.frame(seconds)),
      );
}
