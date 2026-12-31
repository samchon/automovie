import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarHull,
} from "@automovie/geometry";

import type { IRegionReach } from "./IRegionReach";

const hull = AutoMovieGeometryPlanarHull.prepareVertices("x", "z");

/**
 * Outline places, counter-clockwise in x and z, without those that a side
 * between their neighbours already passes within a distance.
 *
 * Searches that end in one corner differ by rounding, which must neither make a
 * side of its own nor give a thin region a width.
 */
export function outlineRegion(
  places: readonly IRegionReach[],
  near: number,
): IRegionReach[] {
  const outline: IRegionReach[] = hull(places);
  for (
    let i: number = 0, kept: number = 0;
    kept < outline.length && outline.length > 1;
  ) {
    const place: IRegionReach = outline[i]!;
    const from: IRegionReach = outline[(i + outline.length -
      1) %
      outline.length]!;
    const to: IRegionReach = outline[(i + 1) % outline.length]!;
    const x: number = to.x - from.x;
    const z: number = to.z - from.z;
    const square: number = x * x + z * z;
    const along: number = square > 0
      ? Math.min(
          1,
          Math.max(
            0,
            ((place.x - from.x) * x + (place.z - from.z) * z) / square,
          ),
        )
      : 0;
    if (
      AutoMovieGeometryMath.hypot(place.x - from.x - along * x, place.z - from.z - along * z) <=
      near
    ) {
      outline.splice(i, 1);
      i %= outline.length;
      kept = 0;
    } else {
      i = (i + 1) % outline.length;
      ++kept;
    }
  }
  return outline;
}
