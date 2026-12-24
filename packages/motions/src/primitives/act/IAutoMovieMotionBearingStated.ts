import type { IAutoMovieFrameReference } from "@automovie/interface";

/** A statement of the author holds the end already, so the act states nothing about it. */
export interface IAutoMovieMotionBearingStated {
  /** The variant. */
  readonly type: "stated";

  /** Site of the end. */
  readonly end: IAutoMovieFrameReference;
}
