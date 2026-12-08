/**
 * Relative residual tolerance, OSQP's eps_rel; it does not bound each
 * variable's error independently of conditioning.
 *
 * Names the inherited relative residual tolerance and distinguishes residual
 * convergence from a componentwise solution-error guarantee.
 */
export const HUMAN_QUADRATIC_PROGRAM_TOLERANCE: number = 1e-3;
