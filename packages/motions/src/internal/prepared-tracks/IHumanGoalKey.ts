import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * One key posture.
 */
export interface IHumanGoalKey {
  /** Whether it rests here or passes through. */
  type: "stop" | "pass";

  /** The motion's second. */
  time: number;

  /** The posture, its goals the same in every key. */
  posture: IAutoMovieMotionHumanPosture;
}
