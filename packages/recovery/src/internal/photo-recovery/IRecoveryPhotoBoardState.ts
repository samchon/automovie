import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";

/** Immutable trial lens and board-to-camera transforms in metres. */
export interface IRecoveryPhotoBoardState {
  /** Shared across the selected captures. */
  readonly lens: IRecoveryPhotoLens;

  /**
   * Independently posed views in design order.
   *
   * @minItems 1
   */
  readonly poses: readonly IAutoMovieRecoveryMapPose[];
}
