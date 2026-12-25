import { placePoint } from "./placePoint";
import { turnDirection } from "./turnDirection";

/** Carry the point of one link at `points[from]` into the frame of another one. */
export function carryPoint(
  places: Float64Array,
  at: number,
  points: Float64Array,
  from: number,
  into: number,
  out: Float64Array,
): void {
  placePoint(places, at, points, from, out);
  turnDirection(
    places,
    into,
    -1,
    out[0]! - places[into]!,
    out[1]! - places[into + 1]!,
    out[2]! - places[into + 2]!,
    out,
  );
}
