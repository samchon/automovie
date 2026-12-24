import type { IAutoMovieFrameReference } from "@automovie/interface";

/** The end bears nothing while the act meets its target. */
export interface IAutoMovieMotionBearingLifted {
  /** The variant. */
  readonly type: "lifted";

  /** Site of the end. */
  readonly end: IAutoMovieFrameReference;
}
