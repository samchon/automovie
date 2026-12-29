import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { IClearanceEnd } from "./IClearanceEnd";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePose } from "./IClearancePose";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { readBallDistance } from "./readBallDistance";
import { readLinkDistance } from "./readLinkDistance";
import { lowerSum } from "./lowerSum";
import type { sweptApart } from "./sweptApart";
import { upperSum } from "./upperSum";

/**
 * Read one pair at one place of the domain.
 *
 * @param enough Metres above the gap beyond which a lower bound will do.
 * @param slack Metres of clearance slack below the gap.
 * @param open Metres of loop-opening margin below the gap.
 */
export function readClearanceEnd(
  { type, a, b, gap, read, balls }: IClearancePair,
  { at, places, counts }: IClearancePose,
  enough: number,
  slack: number,
  open: number,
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
      return { near: lowerSum(between, -gap), far: Infinity, normal: directionOf(trial), breach: null };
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
      const betweenExcess: number = lowerSum(between, -gap);
      const prunedNear: number = singlePair
        ? Math.max(enough, betweenExcess, lowerSum(trial.near, -gap))
        : Math.max(enough, betweenExcess);
      return { near: prunedNear, far: Infinity, normal: directionOf(trial), breach: null };
    }
  }
  const { near, far, pointA, pointB } = best;
  const normal: Float64Array = directionOf(best);
  const nearExcess: number = lowerSum(near, -gap);
  const farExcess: number = upperSum(far, -gap);
  const breached: boolean =
    counts && isStrictBreach(far, gap, slack, open, farExcess);
  return {
    near: nearExcess,
    far: farExcess,
    normal,
    breach: breached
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

/**
 * Exact strict breach predicate `far - gap + slack + open < 0` on original unrounded terms,
 * using directed fast bounds and falling back to exact dyadic sign only in the 1-ulp band.
 */
function isStrictBreach(
  far: number,
  gap: number,
  slack: number,
  open: number,
  farExcessHi: number,
): boolean {
  if (far === Infinity) return false;
  if (far === -Infinity) return gap < Infinity;
  if (gap === Infinity) return true;
  if (gap === -Infinity) return false;
  const shortHi: number = upperSum(slack, open);
  if (upperSum(farExcessHi, shortHi) < 0) return true;
  const shortLo: number = lowerSum(slack, open);
  if (lowerSum(lowerSum(far, -gap), shortLo) >= 0) return false;
  return (
    AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
      [far],
      [-gap],
      [slack],
      [open],
    ]) === -1
  );
}
