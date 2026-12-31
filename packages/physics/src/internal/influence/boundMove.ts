import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFrameBound } from "./IFrameBound";
import { boundAttitude } from "./boundAttitude";
import { boundCurveMotion } from "./boundCurveMotion";

/**
 * Bound a stored movement over `[from, to)`, in which it has no knot.
 *
 * The turning speed is twice `q' / q`, so it is at most twice the rate of the quaternion over its length, and
 * its rate at most twice `q'' / q + (q' / q)²`.
 *
 * @returns The bound. The turning has none where the quaternion may lose its length in that time.
 */
export function boundMove(
  { place, attitude }: AutoMoviePhysicsInfluencePreparing.IMove,
  from: number,
  to: number,
): IFrameBound {
  const { reach, speed, acceleration }: ReturnType<typeof boundCurveMotion> = boundCurveMotion(place, from, to);
  const slide: Pick<IFrameBound, "reach" | "speed" | "acceleration"> = { reach, speed, acceleration };
  const spin: ReturnType<typeof boundAttitude> = boundAttitude(attitude, from, to);
  if (spin.speed === 0) return { ...slide, turning: 0, twist: 0 };
  const { shortest } = spin;
  if (shortest <= 0) return { ...slide, turning: Infinity, twist: Infinity };
  const rate: number = upperDiv(spin.speed, shortest);
  return {
    ...slide,
    turning: 2 * rate,
    twist: 2 * upperSum(upperDiv(spin.acceleration, shortest), upperProduct(rate, rate)),
  };
}
