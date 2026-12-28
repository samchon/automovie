import { centreDifference } from "./centreDifference";
import { turnDirection } from "./turnDirection";

/**
 * Carry the point of one link at `points[from]` into the frame of another one.
 *
 * Subtracts link origins before adding rotated local coordinates via {@link centreDifference}
 * so a large common world translation cannot swallow local offsets.
 */
export function carryPoint(
  places: Float64Array,
  at: number,
  points: Float64Array,
  from: number,
  into: number,
  out: Float64Array,
): void {
  turnDirection(
    places,
    at,
    1,
    points[from]!,
    points[from + 1]!,
    points[from + 2]!,
    out,
  );
  turnDirection(
    places,
    into,
    -1,
    centreDifference(places[into]!, places[at]!, 0, out[0]!),
    centreDifference(places[into + 1]!, places[at + 1]!, 0, out[1]!),
    centreDifference(places[into + 2]!, places[at + 2]!, 0, out[2]!),
    out,
  );
}
