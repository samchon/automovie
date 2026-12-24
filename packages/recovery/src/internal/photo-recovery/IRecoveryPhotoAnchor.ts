import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/** A known point of a scene and where a photo shows it. */
export interface IRecoveryPhotoAnchor {
  /** Its place in the common world frame, in any one unit of length. */
  readonly site: Readonly<AutoMovieVector3Tuple>;

  /** Distortion-corrected pixel centre in the supplied calibration chart. */
  readonly pixel: Readonly<AutoMovieVector2Tuple>;

  /**
   * Standard deviation of each pixel coordinate. Omit it for the uncertainty of
   * the view.
   *
   * @exclusiveMinimum 0
   */
  readonly uncertaintyPx?: number;
}
