import type { IRecoveryLimitedEvaluation } from "../least-squares/IRecoveryLimitedEvaluation";

/** Cost-only pixel residual summary of a map at one state. */
export interface IRecoveryMapEvaluation extends IRecoveryLimitedEvaluation {
  /** Sum of the squared pixel errors. */
  readonly squared: number;

  /** Largest pixel error. */
  readonly worst: number;

  /** Barrier pixel limit used during evaluation (`Infinity` when unconstrained). */
  readonly limitPx: number;

  /** Barrier weight used during evaluation. */
  readonly weight: number;

  /** Barrier curvature weight used during evaluation. */
  readonly bend: number;
}
