import { turnDirection } from "./turnDirection";

/** Carry the point of a link at `points[from]` into the world. */
export function placePoint(
  places: Float64Array,
  at: number,
  points: Float64Array,
  from: number,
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
  out[0]! += places[at]!;
  out[1]! += places[at + 1]!;
  out[2]! += places[at + 2]!;
}
