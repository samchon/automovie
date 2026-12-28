import type {
  IAutoMovieRecoveryResectionRefinement,
} from "../fitting/IAutoMovieRecoveryResectionRefinement";
import type {
  IAutoMovieRecoveryMapPose,
} from "../map/IAutoMovieRecoveryMapPose";
import type {
  IAutoMovieRecoveryResectionDesignTrace,
} from "./IAutoMovieRecoveryResectionDesignTrace";
import type {
  IAutoMovieRecoveryResectionScore,
} from "./IAutoMovieRecoveryResectionScore";

/**
 * Synchronous diagnostic evidence from the unchanged robust resection path.
 * Each event is an owned snapshot, so observer mutation cannot alter the fit.
 * The observer accounts for any retained history; observer errors propagate.
 */
export interface IAutoMovieRecoveryResectionTrace {
  /** Proposal draw or final fixed-subset refit. */
  phase: "proposal" | "final-refit";

  /** Zero-based draw number or zero-based final-refit number. */
  index: number;

  /** Copied three sampled indices, or complete input support of a final refit. */
  sample: readonly number[];

  /** The poses of the sampled points, absent for a final refit. */
  design: IAutoMovieRecoveryResectionDesignTrace | null;

  /** Declared numerical refusal text; an unexpected error instead propagates. */
  error: string | null;

  /** Best pose of the sample or current pose before optional refinement. */
  beforePose: IAutoMovieRecoveryMapPose | null;

  /**
   * Same-population score before refinement, absent after initialization
   * failure.
   */
  before: IAutoMovieRecoveryResectionScore | null;

  /** Whether this event actually entered the fixed-subset nonlinear solver. */
  refinementAttempted: boolean;

  /**
   * Actual local report, including nonconvergence; absent if unattempted or
   * thrown.
   */
  refinement: IAutoMovieRecoveryResectionRefinement.IResult | null;

  /** Proposal retained by local comparison, or converged final-refit pose. */
  afterPose: IAutoMovieRecoveryMapPose | null;

  /**
   * Same-population score used after refinement; absent for a failed final
   * refit.
   */
  after: IAutoMovieRecoveryResectionScore | null;

  /** Exact final-refit membership equality; null for proposals or failed refits. */
  stable: boolean | null;
}
