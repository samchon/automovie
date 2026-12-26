import type { IClearanceEnd } from "./IClearanceEnd";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePose } from "./IClearancePose";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { readBallDistance } from "./readBallDistance";
import { readLinkDistance } from "./readLinkDistance";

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
): IClearanceEnd {
  const { best, trial } = work;
  if (read !== null) {
    const distance: number = read(places);
    readBallDistance("apart", balls, 0, 1, ends(), best);
    const valid: number = Number.isFinite(distance) ? distance : NaN;
    best.near = valid;
    best.far = valid;
    best.distance = valid;
  } else {
    const between: number = type === "inside"
      ? -Infinity
      : readBallDistance("apart", balls, 0, 1, ends(), trial);
    if (between >= gap + enough)
      return { near: between - gap, far: Infinity, normal: directionOf(trial), breach: null };
    if (
      !readLinkDistance(type === "inside" ? "inside" : "apart", a.solids, 7 * a.link, b.solids, 7 * b.link, places, gap + enough, work)
    )
      return { near: Math.max(enough, between - gap), far: Infinity, normal: directionOf(trial), breach: null };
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

  /** The places of both links alone, in the order in which their balls stand. */
  function ends(): Float64Array {
    const two: Float64Array = new Float64Array(14);
    two.set(places.subarray(7 * a.link, 7 * a.link + 7));
    two.set(places.subarray(7 * b.link, 7 * b.link + 7), 7);
    return two;
  }
  function directionOf(
    { normal: { x, y, z } }: IClearanceReadout,
  ): Float64Array {
    return Float64Array.of(x, y, z);
  }
}
