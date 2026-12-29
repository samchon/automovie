import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IClearanceEnd } from "./IClearanceEnd";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePose } from "./IClearancePose";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { readBallDistance } from "./readBallDistance";
import { readLinkDistance } from "./readLinkDistance";
import type { sweptApart } from "./sweptApart";
import { upperSum } from "./upperSum";

/**
 * Read one pair at one place of the domain.
 *
 * @param enough Metres above the gap beyond which a lower bound will do.
 * @param short Metres below the gap beyond which it is a breach.
 */
export function readClearanceEnd(
  { type, a, b, gap, read, balls }: IClearancePair,
  { at, places, counts }: IClearancePose,
  enough: number,
  short: number,
  work: IClearanceWorkspace,
  excludes?: ReturnType<typeof sweptApart>,
): IClearanceEnd {
  const { best, trial } = work;
  const atA: number = 7 * a.link;
  const atB: number = 7 * b.link;
  if (read !== null) {
    const distance: number = read(places);
    readBallDistance("apart", balls, 0, 1, places, atA, atB, work, best);
    // A measured distance can overflow, and an infinite one bounds the excess on neither side.
    if (AutoMovieGeometryMath.overflowsBinary64(distance))
      return { near: -Infinity, far: Infinity, normal: directionOf(best), breach: null };
    best.near = distance;
    best.far = distance;
    best.distance = distance;
  } else {
    const cutoff: number = upperSum(gap, enough);
    const between: number = type === "inside"
      ? -Infinity
      : readBallDistance("apart", balls, 0, 1, places, atA, atB, work, trial, false);
    if (between >= cutoff)
      return { near: between - gap, far: Infinity, normal: directionOf(trial), breach: null };
    const singlePair: boolean =
      type === "apart" && a.solids.length === 1 && b.solids.length === 1;
    trial.near = -Infinity;
    if (
      (type === "apart" && gap >= 0 && enough >= 0 && excludes?.(a, b, places, cutoff)) ||
      !readLinkDistance(
        type === "inside" ? "inside" : "apart",
        a.solids,
        atA,
        b.solids,
        atB,
        places,
        cutoff,
        work,
        singlePair,
      )
    ) {
      const prunedNear: number = singlePair
        ? Math.max(enough, between - gap, trial.near - gap)
        : Math.max(enough, between - gap);
      return { near: prunedNear, far: Infinity, normal: directionOf(trial), breach: null };
    }
  }
  const { near, far, pointA, pointB } = best;
  const normal: Float64Array = directionOf(best);
  return {
    near: near - gap,
    far: far - gap,
    normal,
    breach: counts && far - gap < -short
      ? {
          at,
          distance: far,
          pointA: { ...pointA },
          pointB: { ...pointB },
          normal: { ...best.normal },
        }
      : null,
  };

  function directionOf(
    { normal: { x, y, z } }: IClearanceReadout,
  ): Float64Array {
    return Float64Array.of(x, y, z);
  }
}
