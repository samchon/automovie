import type { IHumanQuadraticWorkspaceWork } from "./IHumanQuadraticWorkspaceWork";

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
