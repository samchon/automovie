import { countEncodedFrames } from "./countEncodedFrames";

/** Derive each second from its integer index to avoid accumulated rounding. */
export function buildEncodedFrameTimes(
  fps: number,
  durationSeconds: number,
): number[] {
  return Array.from(
    { length: countEncodedFrames(fps, durationSeconds) },
    (_: unknown, index: number): number => index / fps,
  );
}
