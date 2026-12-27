import { squared } from "./squared";

/**
 * Set points of a line that lie in one place a little apart, so that each piece has a direction.
 *
 * They go toward the next point that lies elsewhere, and those at the end of the line toward the one before
 * them. The points around them stay.
 *
 * @param rest Three numbers for each point, in the order of the line.
 * @param closed Whether the last point joins the first.
 * @param step Metres between two of them, or less where the neighbour is near.
 * @returns The same list when no two neighbours lie in one place, and when all points do.
 */
export function spreadPoints(
  rest: Float64Array,
  closed: boolean,
  step: number,
): Float64Array {
  const count: number = rest.length / 3;
  function apart(a: number, b: number): number {
    return Math.sqrt(
      squared(rest[3 * b] - rest[3 * a]) + squared(rest[3 * b + 1] - rest[3 * a + 1]) + squared(rest[3 * b + 2] - rest[3 * a + 2]),
    );
  }
  let out: Float64Array = rest;
  for (let from: number = 0, to: number = 0; from < count; from = to + 1) {
    to = from;
    while (to + 1 < count && apart(from, to + 1) === 0) ++to;
    /** Whether the line comes back to its first point here. */
    const returns: boolean = closed &&
      to === count - 1 &&
      from > 0 &&
      apart(from, 0) === 0;
    const pieces: number = to - from + Number(returns);
    if (pieces === 0) continue;
    const ahead: number = to + 1 < count ? to + 1 : closed && !returns ? 0 : -1;
    const next: number = ahead >= 0 && apart(from, ahead) > 0
      ? ahead
      : from - 1;
    if (next < 0) continue;
    const gap: number = apart(from, next);
    const share: number = Math.min(step, gap / 2) / pieces / gap;
    if (out === rest) out = rest.slice();
    for (let point: number = from; point <= to; ++point) {
      const steps: number = next === ahead
        ? point - from
        : to - point + Number(returns);
      for (let axis: number = 0; axis < 3; ++axis)
        out[3 * point +
          axis] +=
          steps * share * (rest[3 * next +
          axis] -
          rest[3 * point +
          axis]);
    }
  }
  return out;
}
