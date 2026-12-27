import { turnDirection } from "./turnDirection";

/**
 * Place a corner relative to the origin of another link. Subtract positions before
 * adding any local offsets, so a common translation cannot swallow a corner or radius.
 *
 * @returns A scale for rounding the projection outwards, including all inputs to
 *   the rotation even where its components cancel.
 */
export function projectCorner(
  places: Float64Array,
  link: number,
  origin: number,
  hull: Float64Array,
  at: number,
  out: Float64Array,
): number {
  turnDirection(places, link, 1, hull[at]!, hull[at + 1]!, hull[at + 2]!, out);
  let scale: number = hull[at + 3]!;
  for (let axis: number = 0; axis < 3; ++axis) {
    const delta: number = places[link + axis]! - places[origin + axis]!;
    out[axis]! += delta;
    scale += Math.abs(delta) + Math.abs(hull[at + axis]!);
  }
  return scale;
}
