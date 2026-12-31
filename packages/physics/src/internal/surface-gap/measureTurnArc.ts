import { upperHalf } from "../clearance/upperHalf";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IGapTurn } from "./IGapTurn";

/**
 * Metres by which a point of a turning surface leaves the straight line between its two places.
 *
 * Linear interpolation over a unit interval misses a twice differentiable
 * path by at most one eighth of its maximum acceleration. For a uniform
 * turn this also bounds the tangential error at the same time on the chord.
 *
 * @param turn The motion, or `null` where no even turn leads from one place to the other.
 * @returns The height, or `null` without a motion.
 */
export function measureTurnArc(turn: IGapTurn | null): number | null {
  if (turn === null) return null;
  const speed: number = upperProduct(turn.radius, turn.angle);
  const acceleration: number = upperProduct(speed, turn.angle);
  return upperSum(upperHalf(upperHalf(upperHalf(acceleration))), turn.off);
}
