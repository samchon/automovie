import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

/**
 * One integrated stretch of a drive, read up to its last second.
 */
export interface IPiece {
  end: number;
  path: IAutoMovieIntegrateMotionTrajectory.ITrajectory;
}
