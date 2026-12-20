import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";

/**
 * Prepare the conversion of shot seconds to a nonnegative absolute step. A
 * fixed 1e-9 step-space allowance handles near-boundary floating rounding; the
 * caller admits positive clock spacing and checks the step budget, which also
 * refuses an unbounded time.
 */
export function prepareSoftBodyStepAt(
  domain: Pick<ISoftBodyDomainOrCloth, "solver">,
): (t: number) => number {
  const dt: number = domain.solver.fixedStepDuration;
  return (t: number): number =>
    // Pre-roll seconds contribute no elapsed time to the fixed clock.
    Math.floor((t - Math.min(t, 0)) / dt + 1e-9);
}
