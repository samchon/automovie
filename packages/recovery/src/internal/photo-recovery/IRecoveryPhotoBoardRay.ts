import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IRecoveryPhotoLensSample } from "./IRecoveryPhotoLensSample";

/** One forward observation retained until the trial decision. */
export interface IRecoveryPhotoBoardRay {
  /** Site rotated into camera axes, before translation. */
  readonly rotated: AutoMovieVector3Tuple;

  /**
   * Camera depth in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly depth: number;

  /** Horizontal normalized coordinate before distortion. */
  readonly x: number;

  /** Vertical normalized coordinate before distortion. */
  readonly y: number;

  /** Lens evaluation and its reusable polynomial terms. */
  readonly sample: IRecoveryPhotoLensSample;
}
