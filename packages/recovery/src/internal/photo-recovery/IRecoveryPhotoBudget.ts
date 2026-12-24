import type { IAutoMovieSingularMatrixBudget } from "@automovie/interface";

/** Dense Jacobi limits per solve and total active-set work. */
export interface IRecoveryPhotoBudget extends IAutoMovieSingularMatrixBudget {
  /**
   * Maximum number of least-squares faces, including the first.
   *
   * @type int64
   * @minimum 1
   * @maximum 9007199254740991
   */
  readonly maxFaceSolves: number;
}
