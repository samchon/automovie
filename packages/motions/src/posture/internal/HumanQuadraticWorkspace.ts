import type { HumanQuadraticBand } from "./HumanQuadraticBand";
import type { IHumanQuadraticWorkspaceAdaptive } from "./IHumanQuadraticWorkspaceAdaptive";
import type { IHumanQuadraticWorkspacePolish } from "./IHumanQuadraticWorkspacePolish";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";

/*
 * Bind the solver's existing rhs, xt and before without allocating another
 * numeric vector. The returned object lives for that solve only.
 * Parameter transpose: Disposable rhs buffer, distinct from curvature and all live
 * inputs.
 * Parameter curvature: Disposable xt buffer of the same length.
 * Parameter rows: ADMM's m-entry before buffer, consumed only after ADMM ends for
 * active polishing residuals and then final row products.
 * Parameter persistent: Whether a fixed model owns this workspace across solves;
 * false for one-shot scratch.
 * Returns: A solve-owned workspace with a reusable diagnostic record.
 */
export function HumanQuadraticWorkspace(
  transpose: Float64Array,
  curvature: Float64Array,
  rows: Float64Array,
  persistent: boolean = false,
): IHumanQuadraticWorkspaceWork {
  return {
    persistent,
    transpose,
    curvature,
    rows,
    residuals: {
      primal: 0,
      primalScale: 0,
      dual: 0,
      dualScale: 0,
      scaledPrimal: 0,
      scaledPrimalScale: 0,
      scaledDual: 0,
      scaledDualScale: 0,
    },
  };
}

/*
 * Fixed-size scratch owned by one prepared model and overwritten on every
 * solve. Returned iterates always transfer independently of this owner.
 */
export interface IHumanQuadraticWorkspaceMemory {
  /*
   * Read-only initial factor for this fixed P/A and unchanged
   * free/equality/interval classifications; Model invalidates it on any
   * changed scaled classification.
   */
  initialFactor?: IHumanQuadraticWorkspaceFactor;

  /*
   * Initial m-entry row steps from current scaled bound classes and fixed
   * RHO0; adaptation never mutates this baseline.
   */
  rho: Float64Array;

  /*
   * Initial m-entry soft thresholds from current scaled weights and baseline
   * rho; adaptation never mutates this baseline.
   */
  thresholds: Float64Array;

  /*
   * Model sets this after a changed scaled row class or weight; the next
   * solve fully rebuilds both baseline vectors before reading them.
   */
  resetSteps: boolean;

  /*
   * Optional distinct m-entry adaptation buffers; every use overwrites both
   * completely from current base, bounds and weights.
   */
  adapted?: IMemoryAdapted;

  /*
   * M-entry rho*z-y, emitted by the preceding prox step and rebuilt after any
   * rho change.
   */
  rowRhs: Float64Array;

  /*
   * Current soft upper ends plus their thresholds; initial row production and
   * every adaptation overwrite all soft entries.
   */
  softUpper: Float64Array;

  /*
   * Current soft lower ends minus their thresholds, with the same
   * current-bound/rho lifetime as softUpper.
   */
  softLower: Float64Array;

  /*
   * Distinct disposable rhs, xt, previous multipliers and factor storage.
   */
  work: IHumanQuadraticWorkspaceWork;

  /*
   * Only a discarded ADMM or polishing candidate, never returned state; every
   * entry is reset or overwritten before reuse.
   */
  spare?: IMemorySpare;
}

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
  residuals: HumanQuadraticBand.IResiduals;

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

/*
 * The record of `IWorkActive`'s site.
 */
type IWorkActive = { rows: number[]; bounds: number[] };

/*
 * The record of `IMemorySpare`'s site.
 */
type IMemorySpare = { x: Float64Array; z: Float64Array; y: Float64Array };

/*
 * The record of `IMemoryAdapted`'s site.
 */
type IMemoryAdapted = { rho: Float64Array; thresholds: Float64Array };
