import type { AutoMoviePhysicsRollingResistance } from "../../services/AutoMoviePhysicsRollingResistance";

/**
 * Compute the rolling-resistance contact-patch lever arm `a = C_rr * R` (m)
 * from a dimensionless rolling resistance coefficient `C_rr` (retarding force
 * over normal load) and the rolling body's radius `R` (m).
 *
 * Returns `0` when `coefficient` or `radius` is non-positive or non-finite.
 *
 * @reference Beer, Johnston, Mazurek, Cornwell and Self, Vector Mechanics for
 *   Engineers: Statics, 11th ed., McGraw-Hill, Ch. 8: rolling-resistance
 *   offset (lever arm `a = C_rr R`).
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
