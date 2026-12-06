import type {
  IAutoMovieCaptureFindingDiff,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

/**
 * One finding identity within one round.
 */
export interface ICaptureFindingSummary {
  /**
   * Fields that identify the finding across rounds.
   */
  identity: Omit<IAutoMovieCaptureFindingDiff.IIdentity, "category">;

  /**
   * Address of the coverage shared by the findings of this obligation.
   */
  obligation: string;

  /**
   * The worst observation across the identity's episodes.
   */
  worst: IAutoMovieInspectionDiagnostics.IObservation;

  /**
   * Episodes whose actual samples must be covered.
   */
  episodes: IAutoMovieInspectionDiagnostics.IEpisode[];
}
