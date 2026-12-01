import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";

/*
 * One polishing factor and the exact fixed-matrix/active-set dependencies
 * that formed it; current bound values enter only the right-hand side.
 */
export interface IHumanQuadraticWorkspacePolish {
  /*
   * Exactly shared scaled P/A identity, tying together immutable curvature,
   * row coefficients and dimensions.
   */
  p: Float64Array[];

  /*
   * Regularization used by P plus delta I and active row products divided by
   * delta.
   */
  delta: number;

  /*
   * Copied ordered active row indices; each contributes one unchanged outer
   * product.
   */
  active: Int32Array;

  /*
   * Canonical factor excluded from mutable system storage until replacement.
   */
  matrices: IHumanQuadraticWorkspaceFactor;
}
