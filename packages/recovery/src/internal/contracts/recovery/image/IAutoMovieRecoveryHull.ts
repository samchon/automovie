import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * The largest body that every silhouette allows, as closed outward triangles.
 * The object lies inside it. A hollow that no silhouette shows is filled.
 */
export interface IAutoMovieRecoveryHull {
  /** Vertices on the edges of the silhouettes, in millimetres. */
  verticesMm: AutoMovieVector3Tuple[];

  /** Faces that turn counterclockwise seen from outside. */
  triangles: [number, number, number][];

  /** Distance of the tested points along each axis. */
  spacingMm: AutoMovieVector3Tuple;
}
