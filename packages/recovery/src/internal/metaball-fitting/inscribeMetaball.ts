import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple as Point } from "@automovie/interface";

import type { IMetaballProbe } from "./IMetaballProbe";
import type { IMetaballSphere } from "./IMetaballSphere";
import type { IMetaballSurface } from "./IMetaballSurface";

/**
 * Find the largest ball within the surface that touches it at a sample.
 *
 * Start from the ball through the opposite wall. While the surface reaches into
 * it, shrink it to the ball through the sample and the deepest point `p`, whose
 * radius is `|p - s|² / 2 m.(p - s)` for the sample `s` and the inner normal
 * `m`. The surface is known to the tolerance, so a shallower point does not
 * count. Every turn then shrinks the radius by more than half the tolerance.
 *
 * @reference [Ma, Bae and Choi 2012](https://doi.org/10.1007/s00371-011-0594-7): the shrinking ball for medial points
 * @param tolerance Depth of a point that does not count, in metres.
 */
export function inscribeMetaball(
  surface: Pick<IMetaballSurface, "nearest">,
  probe: Pick<IMetaballProbe, "centroid" | "normal" | "thickness">,
  tolerance: number,
): IMetaballSphere {
  const { centroid, normal, thickness } = probe;
  let size: number = thickness / 2;
  let center: Point = V.sub(centroid, V.scale(normal, size));
  for (let step: number = 0; step < MAX_STEPS; ++step) {
    center = V.sub(centroid, V.scale(normal, size));
    const deepest: Point = surface.nearest(center);
    if (size - V.distance(center, deepest) <= tolerance)
      return { center, size };
    const chord: Point = V.sub(deepest, centroid);
    const denom: number = -2 * V.dot(normal, chord);
    if (denom <= 0) return { center, size };
    const nextSize: number = V.dot(chord, chord) / denom;
    if (nextSize <= 0 || nextSize >= size) return { center, size };
    size = nextSize;
  }
  return { center, size };
}

/** Bound shrinking-ball steps against degenerate or non-converging nearest queries. */
const MAX_STEPS: number = 64;
