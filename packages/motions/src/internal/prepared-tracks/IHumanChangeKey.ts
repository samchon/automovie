import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** One action-second comparison of the changed posture with its base. */
export interface IHumanChangeKey {
  /**
   * Whether the change rests here or passes through.
   */
  type: "stop" | "pass";

  /**
   * The motion's second.
   */
  time: number;

  /**
   * The posture beneath, its joints all written.
   */
  beneath: IAutoMovieMotionHumanPosture;

  /**
   * The posture changed, its leg goals the feet it plants.
   */
  changed: IAutoMovieMotionHumanPosture;
}
