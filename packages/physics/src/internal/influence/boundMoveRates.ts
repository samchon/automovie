import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { SPARE } from "../free-flight/SPARE";
import type { IFrameRates } from "./IFrameRates";
import type { IRates } from "./IRates";
import { boundAttitude } from "./boundAttitude";
import { boundCurveRates } from "./boundCurveRates";
import { multiplyRates } from "./multiplyRates";
import { powerRates } from "./powerRates";
import { stillRates } from "./stillRates";

/**
 * Bound all rates of a stored movement over `[from, to)`, in which it has no knot.
 *
 * A vector is turned by the quaternion over its length on one side and its inverse on the other, each of which takes a length
 * as it is.
 *
 * @returns The bound. The rates of the rotation have none where the quaternion may lose its length in that time.
 */
export function boundMoveRates(
  { place, attitude }: AutoMoviePhysicsInfluencePreparing.IMove,
  from: number,
  to: number,
): IFrameRates {
  const slide: IRates = boundCurveRates(place, from, to);
  const { speed, acceleration, cubic, shortest, longest }: ReturnType<typeof boundAttitude> = boundAttitude(attitude, from, to);
  if (speed === 0) return { place: slide, turn: stillRates(1 + SPARE) };
  const stored: IRates = { terms: [longest, speed, acceleration / 2, cubic, 0, 0], rest: 0 };
  const inverse: IRates = powerRates(multiplyRates(stored, stored), Math.max(0, shortest) * Math.max(0, shortest), -1 / 2);
  const [, first, ...others]: readonly number[] = multiplyRates(stored, inverse).terms;
  // Only what the rate has beside the quaternion turns it.
  const unit: IRates = {
    terms: [1 + SPARE, Math.min(first!, shortest > 0 ? upperDiv(speed, shortest) : Infinity), ...others],
    rest: 0,
  };
  const turn: IRates = multiplyRates(unit, unit);
  return { place: slide, turn };
}
