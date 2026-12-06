import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A body settling into a posture held in a frame (`prepareHumanSettle`).
 */
export interface IHumanSettle {
  /** The posture it leaves, at a second. */
  before: (t: number) => IAutoMovieMotionHumanPosture;

  /** The posture it reaches, in the frame. */
  posture: IAutoMovieMotionHumanPosture;

  /** The frame, read live. */
  frame: IAutoMovieMotionFrameTarget;

  /** The points the root passes, in order. */
  via: readonly IAutoMovieMotionFrameTarget[];

  /** The action second it leaves. */
  start: number;

  /** The action second it arrives, later than `start`. */
  end: number;

  /** The ratio of the window's clock at a second. */
  ratio: (t: number) => number;
}
