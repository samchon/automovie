import type { IAutoMovieRecoveryMapJointStep } from "@automovie/interface";

import type { IRecoveryLeastSquaresModel } from "../least-squares/IRecoveryLeastSquaresModel";
import type { IRecoveryLeastSquaresStep } from "../least-squares/IRecoveryLeastSquaresStep";

/** Linearized map whose landmarks are eliminated before its cameras. */
export interface IRecoveryMapJointModel extends IRecoveryLeastSquaresModel<IAutoMovieRecoveryMapJointStep> {
  /**
   * Smallest singular value of the reduced camera design over the largest.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly cameraDesignRatio: number;

  /**
   * Smallest such ratio among the landmarks.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly minimumPointDesignRatio: number;

  /** Solve for a nonnegative damping, retaining the metric on request. */
  readonly solve: (
    damping: number,
    retainMetric?: boolean,
  ) => IRecoveryLeastSquaresStep<IAutoMovieRecoveryMapJointStep>;
}
