import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieRecoveryHullView } from "./IAutoMovieRecoveryHullView";

/** Silhouettes of one fixed object and the space to carve it from. */
export interface IAutoMovieRecoveryHullInput {
  /** Silhouettes with cameras in one common millimetre frame. */
  views: IAutoMovieRecoveryHullView[];

  /** Lower corner of the box that holds the object. */
  minimumMm: AutoMovieVector3Tuple;

  /** Upper corner of the box that holds the object. */
  maximumMm: AutoMovieVector3Tuple;

  /**
   * Distance of the points that are tested. A part thinner than this can be
   * missed.
   *
   * @exclusiveMinimum 0
   */
  spacingMm: number;

  /**
   * How near to the silhouette's edge each vertex is placed.
   *
   * @exclusiveMinimum 0
   */
  toleranceMm: number;

  /**
   * Largest number of tested points. A finer spacing is widened until it fits.
   *
   * @minimum 27
   */
  maxSamples: number;
}
