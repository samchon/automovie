import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieGeometryMetaball } from "@automovie/geometry";
import type { IAutoMovieMetaball, AutoMovieVector3Tuple as Point } from "@automovie/interface";

import type { IMetaballDistance } from "./IMetaballDistance";
import { metaballSizeRatio } from "./metaballSizeRatio";

/**
 * Measure how far a sample lies from the surface of a field.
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
  point: Point,
  bound: number,
): IMetaballDistance {
  const sample: AutoMovieGeometryMetaball.ISample = field.sample(point);
  const slope: number = V.norm(sample.gradient);
  const offset: number = 1 - sample.density;
  if (offset <= 0)
    return -offset < bound * slope
      ? { type: "field", value: offset / slope, sample, slope }
      : { type: "bound", value: -bound };
  let nearest: number = Infinity;
  let owner: number = 0;
  for (let i: number = 0; i < balls.length; ++i) {
    const { center, radius, strength }: IAutoMovieMetaball.IBall = balls[i]!;
    const gap: number = V.distance(point, center) - radius * metaballSizeRatio(strength);
    if (gap < nearest) {
      nearest = gap;
      owner = i;
    }
  }
  return offset < nearest * slope
    ? { type: "field", value: offset / slope, sample, slope }
    : { type: "ball", value: nearest, ball: owner };
}
