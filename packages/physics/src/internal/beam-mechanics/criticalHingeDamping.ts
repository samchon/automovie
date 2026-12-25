import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";

/**
 * Viscous torsional damping coefficient `c = 2 ζ √(k J)` for a single-degree-
 * of-freedom rotational spring-inertia mode.
 *
 * Returns `0` when stiffness, inertia, or damping ratio is non-positive or
 * non-finite.
 *
 * @reference Rao, Mechanical Vibrations, 6th ed., Pearson, Ch. 2: critical
 *   viscous damping `c_c = 2 √(k J)` of a single-degree-of-freedom oscillator.
 */
export function criticalHingeDamping(
  props: AutoMoviePhysicsBeamMechanics.ICriticalDampingProps,
): number {
  const { stiffness, inertia, damping } = props;
  if (
    !(stiffness > 0) ||
    !Number.isFinite(stiffness) ||
    !(inertia > 0) ||
    !Number.isFinite(inertia) ||
    !(damping > 0) ||
    !Number.isFinite(damping)
  )
    return 0;
  return 2 * damping * Math.sqrt(stiffness * inertia);
}
