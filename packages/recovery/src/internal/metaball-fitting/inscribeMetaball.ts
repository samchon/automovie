import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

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
  for (let step: number = 1; ; ++step) {
    const center: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(centroid, AutoMovieGeometrySolidVector.scale(normal, size));
    const deepest: AutoMovieVector3Tuple = surface.nearest(center);
    const intrusion: number = size - AutoMovieGeometrySolidVector.distance(center, deepest);
    if (intrusion <= tolerance) return { center, size };
    // Report the last measured sphere, never an untested radius at its old center.
    if (step >= MAX_STEPS) return { center, size, unresolved: intrusion };
    const chord: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(deepest, centroid);
    const denom: number = -2 * AutoMovieGeometrySolidVector.dot(normal, chord);
    if (denom <= 0) return { center, size, unresolved: intrusion };
    const nextSize: number = AutoMovieGeometrySolidVector.dot(chord, chord) / denom;
    if (!(nextSize > 0 && nextSize < size))
      return { center, size, unresolved: intrusion };
    size = nextSize;
  }
}

/** Bound shrinking-ball steps against degenerate or non-converging nearest queries. */
const MAX_STEPS: number = 64;
