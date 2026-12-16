import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** One registered board corner and its native pixel-centre observation. */
export interface IRecoveryPhotoCorner {
  /** Planar coordinates in metres, with a common origin and scale in both axes. */
  readonly site: Readonly<AutoMovieVector2Tuple>;

  /** Observed image coordinates before lens correction. */
  readonly pixel: Readonly<AutoMovieVector2Tuple>;
}
