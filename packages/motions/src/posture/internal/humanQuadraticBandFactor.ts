import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";
import type { IHumanQuadraticWorkspaceWork } from "./IHumanQuadraticWorkspaceWork";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import type { IHumanQuadraticWorkspaceAdaptive } from "./IHumanQuadraticWorkspaceAdaptive";
import { humanQuadraticSystem } from "./humanQuadraticSystem";
import { HumanQuadraticRow } from "./HumanQuadraticRow";
import { HumanQuadraticCholesky } from "./HumanQuadraticCholesky";

/*
 * The Cholesky factor of the reduced step system `P̄ + σI + Āᵀ diag(ρ) Ā`.
 * Parameter s: The scaled problem.
 * Parameter rho: Each row's step size.
 * Parameter sigma: The proximal term.
 * Parameter work: Optional mutable owner for adaptive factorizations; absent for
 * the independently cached initial factor.
 * Returns: Upper U of K=UᵀU; persistent work retains it read-only until an
 * exact dependency miss replaces it.
 */
export function humanQuadraticBandFactor(
  s: IHumanQuadraticBandScaled,
  rho: Float64Array,
  sigma: number,
  work?: IHumanQuadraticWorkspaceWork,
): IHumanQuadraticWorkspaceFactor {
  const retained: IHumanQuadraticWorkspaceAdaptive | undefined = work?.persistent
    ? work.adaptive
    : undefined;
  if (
    retained !== undefined &&
    retained.p === s.p &&
    Object.is(retained.sigma, sigma) &&
    retained.rho.length === rho.length &&
    rho.every((value: number, r: number): boolean =>
      Object.is(value, retained.rho[r]),
    )
  )
    return retained.matrices;
  const matrices: IHumanQuadraticWorkspaceFactor = humanQuadraticSystem(s, sigma, work);
  const k: Float64Array[] = matrices.system;
  for (let r: number = 0; r < s.m; ++r) HumanQuadraticRow(s, k, r, rho[r]!);
  const upper: IHumanQuadraticWorkspaceFactor = HumanQuadraticCholesky(matrices);
  if (work?.persistent) {
    const copied: Float64Array =
      retained?.rho.length === rho.length
        ? retained.rho
        : new Float64Array(rho.length);
    copied.set(rho);
    work.adaptive = { p: s.p, sigma, rho: copied, matrices };
    work.matrices = retained?.matrices;
  }
  return upper;
}
