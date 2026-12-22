import type {
  IAutoMovieMotionFlightImpact as Impact,
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/** Isolate the unique descending level crossing on a leg certified by prepareDragSweep. */
export function prepareDragLanding(
  arc: Flight,
  id: string,
  centre: number,
  gap: number,
  normal: Vector,
): Impact | null | string {
  if (gap < 0) return "The sphere already penetrates the plane at launch.";
  const { start, end } = arc.interval;
  const initial = arc.at(start);
  if (gap === 0 && initial.velocity.y < 0)
    return { id, normal, time: start, before: initial, point: initial.position };
  const last = arc.at(end);
  if (last.position.y > centre || last.velocity.y >= 0) return null;
  let low: number = start;
  let high: number = end;
  let clear: boolean = gap > 0;
  for (;;) {
    const middle: number = low + (high - low) / 2;
    if (middle <= low || middle >= high) break;
    const { position, velocity } = arc.at(middle);
    if (position.y > centre || velocity.y > 0) {
      clear ||= position.y > centre;
      low = middle;
    } else high = middle;
  }
  if (!clear || (high === end && last.position.y < centre))
    return "The film clock cannot separate departure, impact and the endpoint.";
  const before = arc.at(high);
  return { id, normal, time: high, before, point: before.position };
}
