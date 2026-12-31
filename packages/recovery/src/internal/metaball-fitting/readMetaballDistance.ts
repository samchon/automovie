import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
  type AutoMovieGeometryMetaball,
} from "@automovie/geometry";
import type {
  IAutoMovieMetaball,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IMetaballDistance } from "./IMetaballDistance";
import { metaballSizeRatio } from "./metaballSizeRatio";

/**
 * Measure how far a sample lies from the surface of a field.
 *
 * Linearize the cube-root field `u = density^(1/3)` rather than the degree-6
 * density itself: `(1 - u) / |grad u| = 3 u² (1 - u) / |grad D|`. On any single
 * ball this equals `(r² - d²) / (2 r)` identically, independent of hardness, so
 * interior samples cannot drive hardness to infinity to shrink the residual.
 *
 * The first-order distance diverges where the density fades out. Densities only
 * add, so the surface encloses the visible sphere of every ball, and the
 * nearest sphere bounds the distance of an outer sample. The smaller of the two
 * is taken. An inner sample at a stationary point counts as the given bound.
 *
 * @param balls Balls of the field, each harder than one.
 * @param field The same balls, prepared.
 * @param bound Largest distance an inner sample may have, in metres.
 */
export function readMetaballDistance(
  balls: readonly IAutoMovieMetaball.IBall[],
  field: AutoMovieGeometryMetaball.IPrepared,
  point: AutoMovieVector3Tuple,
  bound: number,
): IMetaballDistance {
  const sample: AutoMovieGeometryMetaball.ISample = field.sample(point);
  const slope: number = AutoMovieGeometrySolidVector.norm(sample.gradient);
  const density: number = sample.density;
  if (density >= 1) {
    const cubeRoot: number = AutoMovieGeometryMath.pow(density, 1 / 3);
    const offset: number = 3 * cubeRoot * cubeRoot * (1 - cubeRoot);
    return -offset < bound * slope
      ? { type: "field", value: offset / slope, sample, slope, cubeRoot }
      : { type: "bound", value: -bound };
  }
  let nearest: number = Infinity;
  let owner: number = 0;
  for (let i: number = 0; i < balls.length; ++i) {
    const { center, radius, strength }: IAutoMovieMetaball.IBall = balls[i]!;
    const gap: number = AutoMovieGeometrySolidVector.distance(point, center) -
      radius * metaballSizeRatio(strength);
    if (gap < nearest) {
      nearest = gap;
      owner = i;
    }
  }
  if (density > 0) {
    const cubeRoot: number = AutoMovieGeometryMath.pow(density, 1 / 3);
    const offset: number = 3 * cubeRoot * cubeRoot * (1 - cubeRoot);
    if (offset < nearest * slope)
      return { type: "field", value: offset / slope, sample, slope, cubeRoot };
  }
  return { type: "ball", value: nearest, ball: owner };
}
