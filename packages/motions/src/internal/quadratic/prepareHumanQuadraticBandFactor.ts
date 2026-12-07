import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import { factorHumanQuadraticBand } from "./factorHumanQuadraticBand";
import { prepareHumanQuadraticRow } from "./prepareHumanQuadraticRow";
import { prepareHumanQuadraticSystem } from "./prepareHumanQuadraticSystem";

/**
 * Prepare the Cholesky factor of the reduced system `P̄ + σI + Āᵀ diag(ρ) Ā`.
 *
 * `sigma` is the proximal term. The reader takes each row's step size `ρ` and
 * returns the upper U of K=UᵀU.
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
