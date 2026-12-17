import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

/** A camera initialization conditional on the supplied orientation and chart. */
export interface IRecoveryPhotoSeed {
  /** Caller-supplied scale provenance. Registered and stature sites use metres.
   * A relative trial retains arbitrary site units and supplies no absolute scale. */
  readonly scaleSource: "standing-stature" | "registered-distance" | "relative";

  /** World-to-camera pose in the trial length unit. */
  readonly pose: IAutoMovieRecoveryMapPose;

  /**
   * Smallest-to-largest singular ratio after ray normalization.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly designRatio: number;

  /**
   * Larger endpoint reprojection error in the input pixel chart.
   *
   * @minimum 0
   */
  readonly maximumErrorPx: number;
}
