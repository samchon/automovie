import type { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";

/** A surface with the boxes of its whole way. */
export interface IGapSweep {
  /** The triangles at the beginning. */
  readonly from: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;

  /** The same triangles, in the same order, at the end. */
  readonly to: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;

  /** The tree whose boxes hold both. In place of a triangle stand two corners of its box. */
  readonly boxes: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;
}
