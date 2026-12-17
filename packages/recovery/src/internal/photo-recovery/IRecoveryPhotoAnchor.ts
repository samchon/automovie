import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/** A verified correspondence under the trial pose. */
export interface IRecoveryPhotoAnchor {
  /** Site in the common world frame and scale of this trial. */
  readonly site: Readonly<AutoMovieVector3Tuple>;

  /** Distortion-corrected pixel centre in the supplied calibration chart. */
  readonly pixel: Readonly<AutoMovieVector2Tuple>;
}
