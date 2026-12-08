import type { IAutoMovieMotionHumanClearance } from "@automovie/interface";

/**
 * A piece of the rounded polyline: the arc length it starts at and runs, the
 * heights of its two ends above the path's start, and its point.
 */
export interface IPrepareHumanClearancePathPiece {
  start: number;
  length: number;
  before: number;
  rise: number;
  point: (u: number) => IAutoMovieMotionHumanClearance.IPoint;
}
