import type {
  IAutoMovieRecoveryCameraResidualsScore,
} from "./IAutoMovieRecoveryCameraResidualsScore";
import type {
  IAutoMovieRecoveryEpipolarModelRefinement,
} from "./IAutoMovieRecoveryEpipolarModelRefinement";

/**
 * Callable bounded search and final refit for calibrated epipolar
 * correspondence evidence.
 */

export namespace IAutoMovieRecoveryEpipolarConsensusFitting {
  /**
   * Result of the operation: Draw deterministic distinct five-point proposals,
   * solve each for its essential matrices, and score finite signed Sampson
   * support.
   */
  export interface IResult {
    /**
     * Current calibrated row-major pixel fundamental matrix, or null without a
     * usable candidate.
     */
    matrix: number[] | null;

    /**
     * Current original-order support indices and finite pixel residual
     * statistics.
     */
    score: IAutoMovieRecoveryCameraResidualsScore.IResult;

    /** Completed proposal draws, including recognized numerical refusals. */
    trials: number;

    /**
     * Ideal conditional trial target at the final support or null when a finite
     * target is unavailable.
     */
    requiredTrialsAtFinalSupport: number | null;

    /**
     * Whether proposal count met both the configured floor and final support
     * target.
     */
    conditionalTrialTargetMet: boolean;

    /** Draws that no essential matrix explains. */
    numericalRefusals: number;

    /** Proposals refined because they beat the best so far. */
    localRefinements: number;

    /**
     * Unfinished or numerically refused local refits and recognized numerical
     * exceptions from final re-estimation.
     */
    localRefinementRefusals: number;

    /** Final-support refit attempts, separate from proposal draws. */
    finalReestimations: number;

    /** Last available final-support refinement report, or null. */
    finalRefinement: IAutoMovieRecoveryEpipolarModelRefinement.IResult | null;
  }
}
