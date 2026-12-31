import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILoosePressed } from "./ILoosePressed";

/**
 * Dimensionless depth-to-radius threshold (`1/64`) below which the circular
 * segment integral is evaluated by its exact binomial-integrated series in
 * `t = depth / radius`, avoiding catastrophic cancellation in
 * `radius^2 * atan2(wide, rest) - wide * rest` with truncation error below
 * `5e-19 < Number.EPSILON / 400`. Invariant under length unit rescaling.
 */
const SHALLOW_RATIO: number = 1 / 64;

/** Exact dimensionless constant `2 - pi / 2` for a cylinder submerged past its radius. */
const FULL_CYLINDER_CAP: number = 2 - Math.PI / 2;

/**
 * Read over which area a round surface lies on another one, and how it grows with the depth.
 *
 * An edge goes in as a quarter of a cylinder and the corners together as a ball. The area here
 * is the even one that carries the same load under the whole depth, where the pressure grows
 * evenly with the depth. A sharp corner that goes in alone opens as far as it is deep.
 *
 * @param depth Metres, above 0.
 * @reference Johnson, Contact Mechanics, 1985, section 4.3: a round body and a cylinder on an
 *   elastic foundation, whose pressure at each place follows from the depth there alone.
 */
export function areaOfContact(
  { edge, round, radius }: IRound,
  depth: number,
): Pick<ILoosePressed, "area" | "growth"> {
  if (radius === 0)
    return { area: round * Math.PI * depth * depth, growth: 2 * round * Math.PI * depth };
  let cylArea: number = 0;
  let cylGrowth: number = 0;
  if (edge > 0) {
    if (depth >= radius) {
      cylArea = radius * (2 - (FULL_CYLINDER_CAP * radius) / depth);
      cylGrowth = (FULL_CYLINDER_CAP * radius * radius) / (depth * depth);
    } else if (depth < SHALLOW_RATIO * radius) {
      const t: number = depth / radius;
      cylArea =
        (4 / 3) *
        radius *
        Math.sqrt(2 * t) *
        (1 -
          t *
            (3 / 20 +
              t *
                (3 / 224 +
                  t *
                    (1 / 384 +
                      t *
                        (15 / 22_528 +
                          t *
                            (21 / 106_496 +
                              t * (21 / 327_680 + t * (99 / 4_456_448))))))));
      cylGrowth =
        (2 / 3) *
        Math.sqrt(2 / t) *
        (1 -
          t *
            (9 / 20 +
              t *
                (15 / 224 +
                  t *
                    (7 / 384 +
                      t *
                        (135 / 22_528 +
                          t *
                            (231 / 106_496 +
                              t * (273 / 327_680 + t * (1_485 / 4_456_448))))))));
    } else {
      const wide: number = Math.sqrt(depth * (2 * radius - depth));
      const rest: number = radius - depth;
      const long: number = radius * radius * AutoMovieGeometryMath.atan2(wide, rest) - wide * rest;
      cylArea = long / depth;
      cylGrowth = (2 * wide - cylArea) / depth;
    }
  }
  let ballArea: number = 0;
  let ballGrowth: number = 0;
  if (round > 0) {
    if (depth < radius) {
      ballArea = Math.PI * depth * (radius - depth / 3);
      ballGrowth = Math.PI * (radius - (2 * depth) / 3);
    } else {
      ballArea = Math.PI * radius * radius * (1 - radius / (3 * depth));
      ballGrowth = (Math.PI * radius * radius * radius) / (3 * depth * depth);
    }
  }
  return {
    area: (edge / 2) * cylArea + round * ballArea,
    growth: (edge / 2) * cylGrowth + round * ballGrowth,
  };
}

/** What of a round surface touches. */
interface IRound {
  /** Metres of its rounded edges. A line has one on both of its sides. */
  readonly edge: number;

  /** Part of a whole ball. 1 when it touches alone. */
  readonly round: number;

  /** Radius of both, metres. */
  readonly radius: number;
}
