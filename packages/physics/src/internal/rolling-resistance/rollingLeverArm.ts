import type { AutoMoviePhysicsRollingResistance } from "../../services/AutoMoviePhysicsRollingResistance";

/**
 * Compute the rolling-resistance contact-patch lever arm `coefficient * radius`
 * (m) from a dimensionless rolling resistance coefficient (retarding force over
 * normal load) and the rolling body's radius (m).
 *
 * Returns `0` when `coefficient` or `radius` is non-positive or non-finite.
 */
export function rollingLeverArm(
  props: AutoMoviePhysicsRollingResistance.ILeverArmProps,
): number {
  const { coefficient, radius } = props;
  if (
    !(coefficient > 0) ||
    !Number.isFinite(coefficient) ||
    !(radius > 0) ||
    !Number.isFinite(radius)
  )
    return 0;
  return coefficient * radius;
}
