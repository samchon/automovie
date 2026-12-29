import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { ICrossingSurface } from "../surface-crossing/ICrossingSurface";
import type { IGapProof } from "./IGapProof";
import { boundGapRounding } from "./boundGapRounding";
import { invertGapFrame } from "./invertGapFrame";
import { joinGapFrames } from "./joinGapFrames";
import { measureGapShift } from "./measureGapShift";

/**
 * Tell whether the gap of a proof is greater than what the second surface moved as seen from the
 * first one.
 *
 * The map that brings the first surface back to its proven place takes the second one along.
 * Surfaces whose images have room between them have room themselves, whatever that map does to
 * lengths, so the frames may also grow or be sheared.
 */
export function holdsGap({ proof, a, b }: AutoMoviePhysicsSurfaceGap.IHeld): boolean {
  const { gap, a: one, b: other }: IGapProof = proof as IGapProof;
  const nowA: ICrossingSlot = (a as ICrossingSurface).slot;
  const nowB: ICrossingSlot = (b as ICrossingSurface).slot;
  if (!isSame(one, nowA) || !isSame(other, nowB)) return false;
  if (gap === Infinity) return true;
  const inverse: Float64Array | null = invertGapFrame(nowA.place, HOLD_INV);
  if (inverse === null) return false;
  const mid: Float64Array = joinGapFrames(one.place, inverse, HOLD_MID);
  const back: Float64Array = joinGapFrames(mid, nowB.place, HOLD_BACK);
  const unsure: number =
    boundGapRounding(nowA.extent, nowA.place) + boundGapRounding(nowB.extent, nowB.place);
  return gap - measureGapShift(nowB.extent, other.place, back) > unsure;
}

/** Synchronous call-local scratch frames (never exposed; holdsGap makes no callbacks). */
const HOLD_INV: Float64Array = new Float64Array(12);
const HOLD_MID: Float64Array = new Float64Array(12);
const HOLD_BACK: Float64Array = new Float64Array(12);

/** Whether both have the same vertices in their frames. */
function isSame(one: ICrossingSlot, other: ICrossingSlot): boolean {
  return one.shape === other.shape && one.local === other.local && one.error === other.error;
}
