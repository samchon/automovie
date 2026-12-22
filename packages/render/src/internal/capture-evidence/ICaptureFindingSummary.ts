import type {
  IAutoMovieCaptureFindingDiff,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import type { ITupleMap } from "../inspection-identity/ITupleMap";

/**
 * One finding identity within one round.
 */
export interface ICaptureFindingSummary {
  /**
   * Fields that identify the finding across rounds.
   */
  identity: Omit<IAutoMovieCaptureFindingDiff.IIdentity, "category">;

  /**
   * The identity's fields in the order that finds it in another round.
   */
  address: ITupleMap.Key;

  /**
   * Address of the coverage shared by the findings of this obligation.
   */
  obligation: ITupleMap.Key;

  /**
   * The worst observation across the identity's episodes.
   */
  worst: IAutoMovieInspectionDiagnostics.IObservation;

  /**
   * Episodes whose actual samples must be covered.
   */
  episodes: IAutoMovieInspectionDiagnostics.IEpisode[];
}
