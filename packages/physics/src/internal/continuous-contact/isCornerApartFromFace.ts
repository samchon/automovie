import type { IAutoMovieVector3 } from "@automovie/interface";

import { isSeparatedAlongDirection } from "./isSeparatedAlongDirection";
import { proveApart } from "./proveApart";
import { tightInclusionTolerances } from "./tightInclusionTolerances";

/**
 * Prove that a corner keeps a distance from a triangle while all four corners go straight from their
 * first places to their second ones.
 *
 * @reference [Tight-Inclusion](https://github.com/Continuous-Collision-Detection/Tight-Inclusion): a vertex against a face
 * @param begin The corner, then the three of the triangle.
 * @param end The same four at the end.
 * @param separation The distance to keep, metres.
 * @param tolerance How much nearer than the distance they may come without a proof, metres.
 * @param boxes How many parts of the time and the face are looked at. What is open then counts as not proven.
 * @returns Whether it is proven. `false` says that they may meet, not that they do.
 */
export function isCornerApartFromFace(
  begin: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
  end: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
  separation: number,
  tolerance: number = 1e-6,
  boxes: number = 256,
): boolean {
  if (boxes < 1) return false;
  if (isSeparatedAlongDirection(begin, end, true, separation))
    return true;
  return proveApart(
    [...begin, ...end],
    separation,
    FEATURES,
    tightInclusionTolerances.vertexFace(...begin, ...end, tolerance),
    boxes,
  );
}

const FEATURES: proveApart.IFeatures = {
  spread,
  rounding: {
    touching: 6.661338147750939e-15,
    separated: 7.549516567451064e-15,
  },
  triangle: true,
};

// The bounds of rounding hold for this very order of the operations.
function spread(
  [p0, a0, b0, c0, p1, a1, b1, c1]: readonly number[],
  tLo: number,
  tHi: number,
  uLo: number,
  uHi: number,
  vLo: number,
  vHi: number,
): readonly [number, number] {
  let least: number = Infinity;
  let greatest: number = -Infinity;
  for (let i: number = 0; i < 2; ++i) {
    const t: number = i === 0 ? tLo : tHi;
    const p: number = (p1! - p0!) * t + p0!;
    const a: number = (a1! - a0!) * t + a0!;
    const b: number = (b1! - b0!) * t + b0!;
    const c: number = (c1! - c0!) * t + c0!;
    for (let k: number = 0; k < 2; ++k) {
      const base: number = (b - a) * (k === 0 ? uLo : uHi) + a;
      const one: number = p - ((c - a) * vLo + base);
      const other: number = p - ((c - a) * vHi + base);
      least = Math.min(least, one, other);
      greatest = Math.max(greatest, one, other);
    }
  }
  return [least, greatest];
}
