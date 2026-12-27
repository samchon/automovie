import type { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";

/** A surface as a proof reads it: unbent in its own frame, and bent in the world. */
export interface IGapSide {
  /** Its triangles. */
  readonly tree: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;

  /** Places of the vertices beside `tree`. */
  readonly points: ArrayLike<number>;

  /** The frame in which both stand: three axes and the origin in the world. */
  readonly frame: Float64Array;
}
