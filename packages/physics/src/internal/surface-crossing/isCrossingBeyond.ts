import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingRecord } from "./ICrossingRecord";

/**
 * Tell whether a depth lies beyond what is admitted there by more than the tolerance.
 *
 * It does so when it is so even if the errors of the depth and of the two surfaces made it too
 * deep, and it does not when it is not even if they made it too shallow.
 *
 * @returns `null` where these errors decide.
 */
export function isCrossingBeyond(
  { tolerance, error }: Pick<ICrossingRecord, "tolerance" | "error">,
  place: Pick<ICrossingDepth, "depth" | "error" | "allowed">,
): boolean | null {
  const { depth, allowed }: typeof place = place;
  // An unlimited allowance admits every depth, whatever the errors are.
  if (allowed === Infinity) return false;
  const unsure: number = upperSum(place.error, error);
  if (lowerSum(lowerSum(depth, -allowed), -unsure) > tolerance) return true;
  return upperSum(upperSum(depth, -allowed), unsure) <= tolerance ? false : null;
}
