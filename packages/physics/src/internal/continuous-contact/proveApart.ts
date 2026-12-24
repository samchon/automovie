/*
 * Ported from Tight-Inclusion,
 * https://github.com/Continuous-Collision-Detection/Tight-Inclusion: the search
 * for a root by parts, and the bounds of rounding that its callers hand over.
 *
 * Copyright (c) 2020 Bolun Wang, Zachary Ferguson, Teseo Schneider, Xin Jiang,
 * Marco Attene, and Daniele Panozzo
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import type { IAutoMovieVector3 } from "@automovie/interface";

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
  const filter: number = separation > 0 ? rounding.separated : rounding.touching;
  const axes: readonly IAxis[] = (["x", "y", "z"] as const).map((axis): IAxis => {
    const values: readonly number[] = corners.map((corner) => corner[axis]);
    const size: number = Math.max(1, ...values.map(Math.abs));
    return { values, least: filter * size * size * size + separation };
  });

  // Six numbers for each open box: both ends of the time and of the two coordinates.
  const open: number[] = [0, 1, 0, 1, 0, 1];
  for (let count: number = 0; open.length > 0; ) {
    const vHi: number = open.pop()!;
    const vLo: number = open.pop()!;
    const uHi: number = open.pop()!;
    const uLo: number = open.pop()!;
    const tHi: number = open.pop()!;
    const tLo: number = open.pop()!;

    let isApart: boolean = false;
    let isWithin: boolean = true;
    for (const { values, least } of axes) {
      const [low, high]: readonly [number, number] = spread(values, tLo, tHi, uLo, uHi, vLo, vHi);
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
    if (isWithin || !(widest > 1) || ++count >= boxes) return false;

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
  return true;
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
