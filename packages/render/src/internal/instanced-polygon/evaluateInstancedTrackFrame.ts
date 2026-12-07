import type { IInstancedPolygonTrack } from "./IInstancedPolygonTrack";

/**
 * Resolve the fractional frame index and sample bracket `(lower, upper, frac)`
 * for a film second on a prepared track, accounting for clamping at the ends
 * and an optional shorter final interval (`duration`).
 */
export function evaluateInstancedTrackFrame(
  track: Pick<IInstancedPolygonTrack, "rate" | "start" | "frames" | "duration">,
  seconds: number,
): {
  readonly lower: number;
  readonly upper: number;
  readonly fraction: number;
} {
  const last: number = track.frames - 1;
  if (last <= 0) return { lower: 0, upper: 0, fraction: 0 };
  const local: number = seconds - track.start;
  let frame: number;
  if (track.duration === undefined) {
    frame = Math.min(last, Math.max(0, local * track.rate));
  } else {
    const span: number = track.duration - track.start;
    if (local >= span) frame = last;
    else if (local <= 0) frame = 0;
    else {
      const tail: number = (last - 1) / track.rate;
      if (local < tail) frame = Math.min(last - 1, local * track.rate);
      else frame = last - 1 + (local - tail) / (span - tail);
    }
  }
  const lower: number = Math.floor(frame);
  const upper: number = Math.min(last, lower + 1);
  return {
    lower,
    upper,
    fraction: frame - lower,
  };
}
