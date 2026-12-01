import type { IHumanQuadraticWorkspaceAdaptive } from "./IHumanQuadraticWorkspaceAdaptive";
import type { IHumanQuadraticWorkspacePolish } from "./IHumanQuadraticWorkspacePolish";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import type { IHumanQuadraticBandResiduals } from "./IHumanQuadraticBandResiduals";

/*
 * Borrowed scratch for successive synchronous solves. Transpose and curvature
 * have length n and rows has length m; all are distinct from matrices and
 * live iterates.
 */
export interface IHumanQuadraticWorkspaceWork {
  /*
   * Whether the owner keeps scratch between solves and benefits from bounded
   * factor retention.
   */
  persistent: boolean;

  /*
   * ADMM rhs, reused for Aᵀy, Aᵀδy, polishing's cost rhs and its final Aᵀy.
   */
  transpose: Float64Array;

  /*
   * ADMM xt, reused for Px and then polishing's curvature/direction buffer.
   */
  curvature: Float64Array;

  /*
   * ADMM previous multipliers, then active polishing residuals, then final Ax
   * paired with final Aᵀy for immediate residual admission.
   */
  rows: Float64Array;

  /*
   * Borrowed values, reset and overwritten by every residual check.
   */
  residuals: IHumanQuadraticBandResiduals;

  /*
   * One mutable system/factor band, distinct from the retained polishing
   * factor.
   */
  matrices?: IHumanQuadraticWorkspaceFactor;

  /*
   * Last polishing factor, immutable until replaced; bounds affect its
   * right-hand side, not its matrix.
   */
  polish?: IHumanQuadraticWorkspacePolish;

  /*
   * Last adapted factor with its exact rho/sigma dependencies, separate from
   * mutable system storage.
   */
  adaptive?: IHumanQuadraticWorkspaceAdaptive;

  /*
   * Disposable active row indices and their current bound right-hand sides.
   */
  active?: IWorkActive;

  /*
   * Disposable n-entry polishing rhs, distinct from the cost rhs retained in
   * transpose.
   */
  polishRhs?: Float64Array;
}

type IWorkActive = { rows: number[]; bounds: number[] };
