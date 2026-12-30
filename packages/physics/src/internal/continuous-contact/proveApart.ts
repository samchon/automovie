import type { IAutoMovieVector3 } from "@automovie/interface";

import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { ITightInclusionTolerances } from "./ITightInclusionTolerances";

/**
 * Prove that two features of four corners in all stay apart while each corner goes straight from its
 * first place to its second one.
 *
 * The difference of both features is linear in the time and in the two coordinates on them, so its
 * values over a box of the three lie between those at the corners of the box. A box whose values leave
 * out zero holds no touch, and every other one is halved until it is as small as the tolerances.
 *
 * @reference [Tight-Inclusion](https://github.com/Continuous-Collision-Detection/Tight-Inclusion): roots enclosed by parts, with a bound for rounding
 * @param corners The four corners at the begin, then the same four at the end.
 * @param separation The distance that both have to keep, metres.
 * @returns `true` when both are proven to keep more than the distance all the time, and `false` when they
 *   may come as near as the distance and the tolerance.
 */
export function proveApart(
  corners: readonly IAutoMovieVector3[],
  separation: number,
  { spread, rounding, triangle }: proveApart.IFeatures,
  tolerance: ITightInclusionTolerances,
  boxes: number,
): boolean {
  if (boxes < 1) return false;
  const filter: number = separation > 0
    ? rounding.separated
    : rounding.touching;
  const axes: readonly IAxis[] = (["x", "y", "z"] as const).map(
    (axis): IAxis => {
      const values: number[] = new Array(corners.length);
      let size: number = 0;
      for (let i: number = 0; i < corners.length; ++i) {
        const value: number = corners[i]![axis];
        values[i] = value;
        size = Math.max(size, Math.abs(value));
      }
      // With larger coordinates an intermediate difference can overflow.
      // Leave that component open and let the other components decide.
      if (size > Number.MAX_VALUE / 16) return { values, least: Infinity };
      // Each term in spread has one coordinate factor. All other
      // factors are dimensionless shares in [0, 1]. Allow also for
      // subnormal errors in the four interpolations and their difference.
      const error: number = upperSum(upperProduct(filter, size), 32 * Number.MIN_VALUE);
      return { values, least: upperSum(error, separation) };
    },
  );

  // Six numbers for each open box: both ends of the time and of the two coordinates.
  const open: number[] = [0, 1, 0, 1, 0, 1];
  for (let count: number = 0; open.length > 0; ) {
    // Excluded siblings also consume one visit each.
    if (++count > boxes) return false;
    const vHi: number = open.pop()!;
    const vLo: number = open.pop()!;
    const uHi: number = open.pop()!;
    const uLo: number = open.pop()!;
    const tHi: number = open.pop()!;
    const tLo: number = open.pop()!;

    let isApart: boolean = false;
    let isWithin: boolean = true;
    for (const { values, least } of axes) {
      const [low, high]: readonly [number, number] = spread(
        values,
        tLo,
        tHi,
        uLo,
        uHi,
        vLo,
        vHi,
      );
      if (low > least || high < -least) {
        isApart = true;
        break;
      }
      if (low < -least || high > least) isWithin = false;
    }
    if (isApart) continue;

    // How many tolerances wide the box is.
    const time: number = (tHi - tLo) / tolerance.time;
    const u: number = (uHi - uLo) / tolerance.u;
    const v: number = (vHi - vLo) / tolerance.v;
    const widest: number = Math.max(time, u, v);
    if (isWithin || widest <= 1 || count >= boxes) return false;

    if (time === widest) {
      const mid: number = (tLo + tHi) / 2;
      if (mid <= tLo || mid >= tHi) return false;
      open.push(mid, tHi, uLo, uHi, vLo, vHi, tLo, mid, uLo, uHi, vLo, vHi);
    } else if (u === widest) {
      const mid: number = (uLo + uHi) / 2;
      if (mid <= uLo || mid >= uHi) return false;
      // Behind the long side of a triangle there is no face.
      if (!triangle || mid + vLo <= 1) open.push(tLo, tHi, mid, uHi, vLo, vHi);
      open.push(tLo, tHi, uLo, mid, vLo, vHi);
    } else {
      const mid: number = (vLo + vHi) / 2;
      if (mid <= vLo || mid >= vHi) return false;
      if (!triangle || uLo + mid <= 1) open.push(tLo, tHi, uLo, uHi, mid, vHi);
      open.push(tLo, tHi, uLo, uHi, vLo, mid);
    }
  }
  // A separating axis proves a distance only for features with defined bounds on every axis.
  return axes.every(({ least }) => least >= separation);
}
export namespace proveApart {
  /** Two features that may touch, and how their difference is calculated. */
  export interface IFeatures {
    /** The least and the greatest value of the difference along one axis over a box. */
    readonly spread: (
      values: readonly number[],
      tLo: number,
      tHi: number,
      uLo: number,
      uHi: number,
      vLo: number,
      vHi: number,
    ) => readonly [least: number, greatest: number];

    /** Greatest rounding of the difference at coordinates up to 1, without and with a distance to keep. */
    readonly rounding: { readonly touching: number; readonly separated: number };

    /** Whether the two coordinates lie on a triangle, so that their sum is at most 1. */
    readonly triangle: boolean;
  }
}

interface IAxis {
  readonly values: readonly number[];

  /** A difference up to this may be a touch. */
  readonly least: number;
}
