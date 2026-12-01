import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import { prepareHumanQuadraticSystem } from "./humanQuadraticSystem";
import { HumanQuadraticRow } from "./HumanQuadraticRow";
import { HumanQuadraticCholesky } from "./HumanQuadraticCholesky";

/*
 * The Cholesky factor of the reduced step system `P̄ + σI + Āᵀ diag(ρ) Ā`.
 * Parameter s: The scaled problem.
 * Parameter sigma: The proximal term.
 * Returns: The reader of the upper U of K=UᵀU from each row's step size.
 */
export function prepareHumanQuadraticBandFactor(
  s: IHumanQuadraticBandScaled,
  sigma: number,
): (rho: Float64Array) => IHumanQuadraticWorkspaceFactor {
  const system = prepareHumanQuadraticSystem(s);
  return (rho: Float64Array): IHumanQuadraticWorkspaceFactor => {
    const matrices: IHumanQuadraticWorkspaceFactor = system(sigma);
    const k: Float64Array[] = matrices.system;
    for (let r: number = 0; r < s.m; ++r) HumanQuadraticRow(s, k, r, rho[r]!);
    return HumanQuadraticCholesky(matrices);
  };
}
