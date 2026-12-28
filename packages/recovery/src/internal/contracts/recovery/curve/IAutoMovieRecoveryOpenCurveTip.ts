import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * A point where the surface between two adjacent cuts ends, such as the corner
 * of a cloth, with the one open curve it belongs to.
 */
export interface IAutoMovieRecoveryOpenCurveTip {
  /** Which of the two cuts holds the curve; the point lies towards the other. */
  side: "before" | "after";

  /** Saved open-curve ordinal on that cut. */
  arc: number;

  /** Height of the point along the cutting normal, in millimetres. */
  coordinateMm: number;

  /** The point, in millimetres. */
  pointMm: AutoMovieVector3Tuple;
}
