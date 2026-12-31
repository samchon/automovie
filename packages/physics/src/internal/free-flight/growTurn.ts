import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";

/**
 * Bound the Taylor coefficients of the rotation of an arc, from the order 0 up to 4.
 *
 * It is the exponential of `t w + t² k / 2`, inside that of `t s` for a sway `s`. An exponential of a sum of turnings makes no vector
 * longer than that of the sum of their sizes, so the coefficients are at most those of `exp(t W + t² T / 2)` with the turning `W` and
 * the twist `T` of the pace, which obey `n cₙ = W cₙ₋₁ + T cₙ₋₂`.
 */
export function growTurn(
  { turning, twist }: Pick<AutoMoviePhysicsInfluencePreparing.IPace, "turning" | "twist">,
): readonly [number, number, number, number, number] {
  const next = (order: number, one: number, before: number): number =>
    upperProduct(upperSum(upperProduct(turning, one), upperProduct(twist, before)), ROUND / order);
  const second: number = next(2, turning, 1);
  const third: number = next(3, second, turning);
  return [1, turning, second, third, next(4, third, second)];
}

/** One, and more than a rounded quotient may be too small by. */
const ROUND: number = 1 + 2 * Number.EPSILON;
