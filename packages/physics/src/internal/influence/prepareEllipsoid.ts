import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { IFlowEllipsoid } from "./IFlowEllipsoid";
import { carlsonFirst } from "./carlsonFirst";
import { carlsonSecond } from "./carlsonSecond";

/**
 * Least half axis as a share of the greatest one. A thinner plate acts as this one within
 * the same share, and no quotient of two vanishing numbers is left.
 */
const THIN: number = 1 / 8192;

/**
 * Prepare the ellipsoid that stands for a solid where its proportions alone matter: in a
 * flow so slow that the viscosity decides, and for the fluid that it moves along.
 *
 * All parts follow from the integrals `∫ dλ / Δ` and `∫ dλ / ((a² + λ) Δ)` with `Δ` the
 * root of the product of `a² + λ`, `b² + λ` and `c² + λ`.
 *
 * @param half Half extents of the solid along its own axes, metres.
 * @param volume Its volume, cubic metres. With 0 it is as large as the extents.
 * @reference Lamb, Hydrodynamics, 6th edition, 1932, articles 114 and 124 for the mass
 *   that moves along, 339 for the slow resistance.
 * @reference Happel and Brenner, Low Reynolds Number Hydrodynamics, 1965, chapter 5, for the slow turning.
 */
export function prepareEllipsoid(
  half: readonly [number, number, number],
  volume: number,
): IFlowEllipsoid {
  const greatest: number = Math.max(...half);
  const [x, y, z] = half.map((one) => Math.max(one, THIN * greatest));
  const size: number = volume > 0
    ? Math3.pow(volume / ((4 / 3) * Math.PI * x * y * z), 1 / 3)
    : 1;
  const squares: readonly number[] = [x, y, z].map((one) => (one * size) ** 2);
  const product: number = x * y * z * size * size * size;
  const first: number = 2 * carlsonFirst(squares[0], squares[1], squares[2]);
  const parts: readonly number[] = [0, 1, 2].map((axis) =>
    (2 / 3) * carlsonSecond(squares[(axis + 1) % 3], squares[(axis + 2) % 3], squares[axis]));

  const each = (
    read: (axis: number, next: number, last: number) => number,
  ): [number, number, number] =>
    [read(0, 1, 2), read(1, 2, 0), read(2, 0, 1)];
  return {
    resists: each((a) => (16 * Math.PI) / (first + parts[a] * squares[a])),
    brakes: each((_, b, c) => (16 * Math.PI * (squares[b] + squares[c])) / (3 * (squares[b] * parts[b] + squares[c] * parts[c]))),
    // The three parts times the product add up to 2, so no small difference is taken.
    follows: each((_, b, c) => ((4 / 3) * Math.PI * (2 - product * (parts[b] + parts[c]))) / (parts[b] + parts[c])),
    turns: each((a, b, c) => {
      const [wide, flat]: [number, number] = squares[b] >= squares[c] ? [b, c] : [c, b];
      const [p, q]: [number, number] = [squares[wide], squares[flat]];
      if (p === q) return 0;
      // `flat` has the greatest part, which is 2 less the two others.
      const rest: number = product * (parts[a] + 2 * parts[wide]);
      const lean: number = 2 - rest;
      return ((4 / 15) * Math.PI * product * (p - q) ** 2 * lean) / ((p + q) * rest - 4 * q);
    }),
  };
}
