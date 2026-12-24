import type { IAutoMovieRecoveryMapJointBlock } from "@automovie/interface";

import type { IRecoveryLimitedEvaluation } from "../least-squares/IRecoveryLimitedEvaluation";

/** Every pixel residual of a map at one state. */
export interface IRecoveryMapEvaluation extends IRecoveryLimitedEvaluation {
  /** Sum of the squared pixel errors. */
  readonly squared: number;

  /** Largest pixel error. */
  readonly worst: number;

  /** Weighted rows for each landmark. */
  readonly blocks: readonly IAutoMovieRecoveryMapJointBlock[];
}
