import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Coordinates in a cut's plane. `normal`, `across` and `along` are orthonormal
 * and right-handed, in this order.
 */
export interface ISectionFrame {
  /** A world point on the plane, metres. */
  readonly origin: AutoMovieVector3Tuple;

  /** Unit normal of the plane. */
  readonly normal: AutoMovieVector3Tuple;

  /** Direction of the first coordinate. */
  readonly across: AutoMovieVector3Tuple;

  /** Direction of the second coordinate. */
  readonly along: AutoMovieVector3Tuple;
}
