import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";

import type { IClearanceBreach } from "./IClearanceBreach";
import type { IClearanceEnd } from "./IClearanceEnd";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePose } from "./IClearancePose";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { readBallDistance } from "./readBallDistance";
import { readGapResidual } from "./readGapResidual";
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
    best.under = 0;
    best.over = 0;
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
    trial.under = 0;
    const excluded = type === "apart" && gap >= 0 && enough >= 0 && excludes?.(a, b, places, cutoff);
    if (
      excluded ||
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
        ? Math.max(enough, betweenExcess, lowerSum(lowerSum(trial.near, -trial.under), -gap))
        : Math.max(enough, betweenExcess);
      const far = singlePair && !excluded && best.far !== Infinity
        ? upperSum(best.far, -gap) : Infinity;
      return { near: prunedNear, far, normal: directionOf(trial), breach: null };
    }
  }
  const { far, pointA, pointB } = best;
  const normal: Float64Array = directionOf(best);
  // The verdict follows from the true distance, wherever rounding left the one that was read.
  const most: number = upperSum(far, best.over);
  let nearExcess: number = lowerSum(lowerSum(best.near, -best.under), -gap);
  let farExcess: number = upperSum(most, -gap);
  const projection = read === null && best.over === 0 ? work.bestGap : undefined;
  let breached = counts && isStrictBreach(most, gap, slack, open, farExcess);
  if (projection && nearExcess < -slack && (!breached || farExcess - nearExcess > slack) &&
    !AutoMovieGeometryMath.overflowsBinary64(gap)) {
    // The exact distance can lie just below a cutoff it rounds up to.
    // Subtract the requested gap on the projection grid first. A different
    // solid with an uncertain distance still limits the whole link.
    const residual = readGapResidual(projection, gap);
    if (best.under === 0)
      nearExcess = Math.max(nearExcess, Math.min(residual.near, lowerSum(work.uncertainNear, -gap)));
    farExcess = Math.min(farExcess, residual.far);
    // The greatest float no larger than the excess decides comparison
    // with a single float. Two margins require the original dyadics.
    breached ||= counts && residual.near < -slack &&
      (open === 0 || belowLoopLimit(projection, gap, slack, open));
  }
  let breach: IClearanceBreach | null = null;
  if (breached) {
    breach = {
      at, distance: far, gapUpperBound: most,
      ...(projection && { gapUpperBoundExclusive: true as const }),
      pointA: { ...pointA }, pointB: { ...pointB }, normal: { ...best.normal },
    };
    if (projection) {
      // A projected triangle may own a large scratch grid. Ordering needs
      // only the root, radius, scale and denominator across later poses.
      const { squared, radius, scale, denominator, interior } = projection;
      Object.defineProperty(breach, "projection", {
        value: { squared, radius, scale, denominator, interior },
      });
    }
  }
  return { near: nearExcess, far: farExcess, normal, breach };

  function directionOf(
    { normal: { x, y, z } }: IClearanceReadout,
  ): Float64Array {
    return Float64Array.of(x, y, z);
  }
}

function belowLoopLimit(
  projection: AutoMovieGeometrySeparationOperations.ISeparationGap,
  gap: number,
  slack: number,
  open: number,
): boolean {
  const terms = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([1, gap, slack, open]);
  return AutoMovieGeometrySeparationOperations.compareSeparationGaps(projection, {
    squared: 0n, radius: terms[2]! + terms[3]! - terms[1]!,
    scale: 1 - terms[0]!.toString(2).length, denominator: 1n,
  }) < 0;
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
