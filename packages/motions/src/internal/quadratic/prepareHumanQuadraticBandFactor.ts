import { factorHumanQuadraticBand } from "./factorHumanQuadraticBand";
import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import { prepareHumanQuadraticRow } from "./prepareHumanQuadraticRow";
import { prepareHumanQuadraticSystem } from "./prepareHumanQuadraticSystem";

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
  const system: ReturnType<typeof prepareHumanQuadraticSystem> =
    prepareHumanQuadraticSystem(s, sigma);
  const rows = Array.from({ length: s.m }, (_, r) =>
    prepareHumanQuadraticRow(s, r),
  );
  return (rho: Float64Array): IHumanQuadraticWorkspaceFactor => {
    const matrices: IHumanQuadraticWorkspaceFactor = system();
    const k: Float64Array[] = matrices.system;
    rows.forEach((add, r) => add(k, rho[r]!));
    return factorHumanQuadraticBand(matrices);
  };
}
