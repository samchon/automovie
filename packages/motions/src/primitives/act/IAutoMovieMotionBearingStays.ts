import type { IAutoMovieFrameReference } from "@automovie/interface";

/**
 * The end keeps the place on the other site that it has at the begin of the act.
 *
 * Its place then comes from an earlier moment and from no statement about this one. The
 * report names it.
 */
export interface IAutoMovieMotionBearingStays {
  /** The variant. */
  readonly type: "stays";

  /** Site of the end. */
  readonly end: IAutoMovieFrameReference;

  /** What it stands on. */
  readonly on: IAutoMovieFrameReference;
}
