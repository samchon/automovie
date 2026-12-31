import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A sphere in the registered frame, in metres. */
export interface IMetaballSphere {
  center: AutoMovieVector3Tuple;

  /**
   * Radius of the sphere.
   *
   * @exclusiveMinimum 0
   */
  size: number;

  /** Surface intrusion in metres when inscription stopped outside tolerance. */
  unresolved?: number;
}
