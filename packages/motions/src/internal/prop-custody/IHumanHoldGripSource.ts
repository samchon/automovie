import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/** A hold a person's actions left on a prop. */
export interface IHumanHoldGripSource {
  readonly type: "hold";

  /** The held prop. */
  readonly subject: string;
  readonly hold: IAutoMovieMotionHumanSegment.IHeld;
}
