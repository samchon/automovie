import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  IAutoMovieMetaball,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IMetaballDistance } from "./IMetaballDistance";
import { metaballSizeRatio } from "./metaballSizeRatio";

/**
 * Differentiate a distance by the unknowns of one ball.
 *
 * The unknowns are the centre, `log d` and `log(a - 1)`, where `a` is the
 * hardness and `d` the distance at which the ball alone has the density one.
 * The hardness then leaves the visible sphere where it is, which keeps the two
 * nearly independent. A ball must be harder than one to have such a sphere, and
 * the logarithm of the excess keeps it so.
 *
 * With `v` from the centre to the sample, `q = 1 - v.v / R²` and
 * `1 / R² = (1 - a^(-1/3)) / d²`, the density is `a q³` and its gradient
 * `-6 a q² v / R²`. With `u = D^(1/3)`, the cube-root distance
 * `h(D) / G = 3 u² (1 - u) / G` changes by
 * `(2 / u - 3) dD / G + (h(D) / G²) (n . dg)` for the unit normal `n = -g / G`.
 *
 * @param index Index of the ball.
 * @returns Five derivatives, or `null` where the ball does not act.
 */
export function differentiateMetaballDistance(
  distance: IMetaballDistance,
  index: number,
  ball: IAutoMovieMetaball.IBall,
  point: AutoMovieVector3Tuple,
): number[] | null {
  if (distance.type === "bound") return null;
  const { center, radius, strength }: IAutoMovieMetaball.IBall = ball;
  const v: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(point, center);
  if (distance.type === "ball") {
    if (distance.ball !== index) return null;
    const length: number = AutoMovieGeometrySolidVector.norm(v);
    return [
      -v[0] / length,
      -v[1] / length,
      -v[2] / length,
      -radius * metaballSizeRatio(strength),
      0,
    ];
  }
  const curvature: number = 1 / (radius * radius);
  const square: number = AutoMovieGeometrySolidVector.dot(v, v) * curvature;
  const q: number = 1 - square;
  if (q <= 0) return null;
  const { sample, slope, cubeRoot } = distance;
  const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(sample.gradient, -1 / slope);
  const across: number = AutoMovieGeometrySolidVector.dot(normal, v);
  const ratio: number = distance.value / slope;
  const densitySlope: number = (2 / cubeRoot - 3) / slope;
  const pull: number = 6 * strength * q * q * curvature;
  // The derivative of `pull` by the centre is `bend v`.
  const bend: number = 24 * strength * q * curvature * curvature;
  function combine(density: number, turn: number): number {
    return ratio * turn + densitySlope * density;
  }
  // The derivative of 1 / R² by `a`, times R².
  const sizeRatio = metaballSizeRatio(strength);
  const share: number = AutoMovieGeometryMath.pow(strength, -4 / 3) /
    (3 *
    (sizeRatio *
    sizeRatio));
  const excess: number = strength - 1;
  return [
    ...v.map((component: number, axis: number): number =>
      combine(pull * component, pull * normal[axis]! - bend * component * across)),
    combine(
      6 * strength * q * q * square,
      -12 * strength * q * curvature * (2 * square - q) * across,
    ),
    excess * combine(
      q * q * (q - 3 * strength * square * share),
      -6 * q * curvature * (q + strength * share * (q - 2 * square)) * across,
    ),
  ];
}
