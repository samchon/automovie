import type { IAutoMovieVector3 } from "@automovie/interface";

import { isSeparatedAlongDirection } from "./isSeparatedAlongDirection";
import { proveApart } from "./proveApart";
import { tightInclusionTolerances } from "./tightInclusionTolerances";

/**
 * Prove that two edges keep a distance from each other while all four ends go straight from their first
 * places to their second ones.
 *
 * @reference [Tight-Inclusion](https://github.com/Continuous-Collision-Detection/Tight-Inclusion): an edge against an edge
 * @param begin Both ends of one edge, then both of the other.
 * @param end The same four at the end.
 * @param separation The distance to keep, metres.
 * @param tolerance How much nearer than the distance they may come without a proof, metres.
 * @param boxes How many parts of the time and the edges are looked at. What is open then counts as not proven.
 * @returns Whether it is proven. `false` says that they may meet, not that they do.
 */
export function isEdgeApartFromEdge(
  begin: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
  end: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
  separation: number,
  tolerance: number = 1e-6,
  boxes: number = 256,
): boolean {
  if (boxes < 1) return false;
  if (isSeparatedAlongDirection(begin, end, false, separation))
    return true;
  return proveApart(
    [...begin, ...end],
    separation,
    FEATURES,
    tightInclusionTolerances.edgeEdge(...begin, ...end, tolerance),
    boxes,
  );
}

const FEATURES: proveApart.IFeatures = {
  spread,
  rounding: {
    touching: 6.217248937900877e-15,
    separated: 7.105427357601002e-15,
  },
  triangle: false,
};

// The bounds of rounding hold for this very order of the operations.
function spread(
  [a0, b0, c0, d0, a1, b1, c1, d1]: readonly number[],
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
    const a: number = (a1! - a0!) * t + a0!;
    const b: number = (b1! - b0!) * t + b0!;
    const c: number = (c1! - c0!) * t + c0!;
    const d: number = (d1! - d0!) * t + d0!;
    const near: number = (d - c) * vLo + c;
    const far: number = (d - c) * vHi + c;
    for (let k: number = 0; k < 2; ++k) {
      const place: number = (b - a) * (k === 0 ? uLo : uHi) + a;
      least = Math.min(least, place - near, place - far);
      greatest = Math.max(greatest, place - near, place - far);
    }
  }
  return [least, greatest];
}
