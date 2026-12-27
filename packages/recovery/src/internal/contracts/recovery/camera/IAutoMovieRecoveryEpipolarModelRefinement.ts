import type {
  IAutoMovieRecoveryCameraPoseRefinement,
} from "./IAutoMovieRecoveryCameraPoseRefinement";
import type {
  IAutoMovieRecoveryCameraResidualsScore,
} from "./IAutoMovieRecoveryCameraResidualsScore";

/**
 * Callable local refinement and inlier stabilization for a calibrated epipolar
 * model.
 */

export namespace IAutoMovieRecoveryEpipolarModelRefinement {
  /**
   * Result of the operation: Refine the pose on the current fixed support and
   * score signed Sampson residuals for all tentative pairs.
   */
  export interface IResult {
    /** Current calibrated row-major pixel fundamental matrix. */
    matrix: number[];

    /** Latest measured support ordinals and accepted pixel residual statistics. */
    score: IAutoMovieRecoveryCameraResidualsScore.IResult;

    /** Completed fixed-subset optimizer reports in execution order. */
    fits: IAutoMovieRecoveryCameraPoseRefinement.IResult[];

    /** True when a converged fixed-subset fit leaves the same support indices. */
    converged: boolean;

    /**
     * Observed optimization or support refusal, or null after stabilization. A
     * support cycle returned to an earlier support without keeping one.
     */
    refusal:
      | "optimizer-termination"
      | "support-cycle"
      | "insufficient-refined-support"
      | null;
  }
}
