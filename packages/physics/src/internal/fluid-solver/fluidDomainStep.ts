import type { IAutoMovieFluidDomain } from "@automovie/interface";

/**
 * The integer step index of a fluid domain's fixed clock at a shot second,
 * snapping exact binary64 step multiples within one rounding ULP without an
 * arbitrary time epsilon.
 */
export function fluidDomainStep(
  domain: IAutoMovieFluidDomain,
  time: number,
): number {
  // The fixed clock has no ticks before its origin.
  const elapsed: number = time - Math.min(time, 0);
  const dt: number = domain.solver.fixedStepDuration;
  const quotient: number = elapsed / dt;
  const nearest: number = Math.round(quotient);
  if (
    nearest > 0 &&
    Math.abs(nearest * dt - elapsed) <= Number.EPSILON * Math.max(elapsed, nearest * dt)
  )
    return nearest;
  return Math.floor(quotient);
}
