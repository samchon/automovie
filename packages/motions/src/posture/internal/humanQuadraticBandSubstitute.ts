import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import { HumanQuadraticSubstitute } from "./HumanQuadraticSubstitute";

/*
 * Solve `Uᵀ U x = b` into `x`, using the in-place upper factor.
 * Parameter u: Completed upper factor and exact forward-row copies, with
 * compatible stored dimensions.
 * Parameter b: The right-hand side.
 * Parameter x: The solution.
 * Parameter relaxed: Optional distinct n-entry vector receiving
 * alpha*x+(1-alpha)*old during final-value emission.
 * Parameter alpha: Existing ADMM relaxation coefficient, one when no mixing is
 * requested.
 */
export function humanQuadraticBandSubstitute(
  u: IHumanQuadraticWorkspaceFactor,
  b: Float64Array,
  x: Float64Array,
  relaxed?: Float64Array,
  alpha: number = 1,
): void {
  HumanQuadraticSubstitute(u, b, x, relaxed, alpha);
}
