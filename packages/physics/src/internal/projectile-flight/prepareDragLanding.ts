import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieMotionFlightImpact as Impact,
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieMotionFlightPlane as Plane,
  IAutoMovieProjectileState as State,
} from "@automovie/interface";

/**
 * Isolate the one approaching contact of a dragged sphere with a still plane.
 *
 * The speed along the unit normal obeys `s' = g.n - k |v| s`. Where the plane
 * bears against gravity `g.n < 0`, so `s` never turns positive once it is
 * negative and the sphere meets the plane from above at most once.
 *
 * @param gap The clearance at the start when the caller knows it exactly, such
 *   as zero after a contact.
 */
export function prepareDragLanding(
  { radius }: Pick<Launch, "radius">,
  arc: Flight,
  plane: Pick<Plane, "id" | "point" | "normal">,
  gap?: number,
): Impact | null | string {
  const { id, point, normal } = plane;
  function clearance(state: State): number {
    return V.dot(V.subtract(state.position, point), normal) - radius;
  }
  function meet(time: number, before: State): Impact {
    return {
      id,
      normal,
      time,
      before,
      point: V.addScaled(before.position, normal, -radius),
    };
  }
  const { start, end } = arc.interval;
  const initial: State = arc.at(start);
  const entered: number = gap ?? clearance(initial);
  if (entered < 0) return "The sphere already penetrates the plane at launch.";
  if (entered === 0 && V.dot(initial.velocity, normal) < 0)
    return meet(start, initial);
  const last: State = arc.at(end);
  const left: number = clearance(last);
  if (left > 0 || V.dot(last.velocity, normal) >= 0) return null;
  let low: number = start;
  let high: number = end;
  let clear: boolean = entered > 0;
  for (;;) {
    const middle: number = low + (high - low) / 2;
    if (middle <= low || middle >= high) break;
    const state: State = arc.at(middle);
    const above: boolean = clearance(state) > 0;
    if (above || V.dot(state.velocity, normal) > 0) {
      clear ||= above;
      low = middle;
    } else high = middle;
  }
  if (!clear || (high === end && left < 0))
    return "The film clock cannot separate departure, impact and the endpoint.";
  return meet(high, arc.at(high));
}
