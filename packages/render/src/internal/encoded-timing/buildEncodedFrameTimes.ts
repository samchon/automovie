import { withFrameGrid } from "./withFrameGrid";

/** Derive each second from its integer index to avoid accumulated rounding. */
export function buildEncodedFrameTimes(
  fps: number,
  durationSeconds: number,
): number[] {
  if (fps <= 0 || durationSeconds <= 0) return [];
  return withFrameGrid(fps, (grid): number[] =>
    Array.from(
      { length: grid.frame(durationSeconds) },
      (_: unknown, index: number): number => grid.seconds(index),
    ),
  );
}
