import type { IAutoMovieMotionHumanClearance } from "@automovie/interface";

/**
 * A clearing path: its point at a share of its arc length, and the first
 * share at which it stands a height above its start.
 */
export interface IHumanClearancePath {
  /**
   * The path's point at a share of its arc length in [0, 1].
   */
  (share: number): IAutoMovieMotionHumanClearance.IPoint;

  /**
   * The first share of arc length at which the path stands `height` metres
   * above its start, interpolated within the polyline piece that first
   * reaches it; 1 when it never does, and 1 for a path of zero length.
   */
  lifted: (height: number) => number;
}
