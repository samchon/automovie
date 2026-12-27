import type {
  IAutoMovieRecoveryCameraConsensus,
} from "./IAutoMovieRecoveryCameraConsensus";
import type {
  IAutoMovieRecoveryCameraPairEstimate,
} from "./IAutoMovieRecoveryCameraPairEstimate";
import type {
  IAutoMovieRecoveryCameraRelativePose,
} from "./IAutoMovieRecoveryCameraRelativePose";

/** The observation retained its measurements but failed camera qualification. */
export interface IAutoMovieRecoveryCameraPairEstimateRefused
  extends IAutoMovieRecoveryCameraPairEstimate.IObservations {
  /** The observation does not qualify a relative pose. */
  success: false;

  /** One or more failed qualifications in evaluation order. */
  refusalReasons: [string, ...string[]];

  /** Attempted consensus, or `null` with fewer than five tentative matches. */
  consensus: IAutoMovieRecoveryCameraConsensus | null;

  /**
   * The best relative pose found, which missed the checks that `refusalReasons`
   * names. `null` when no pose was found.
   */
  pose: IAutoMovieRecoveryCameraRelativePose | null;
}
