import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

/**
 * A moving body's world frame as a pure function of film seconds, prepared
 * once: a hop, a flight, an orbit or a swing from hold to hold.
 */
export interface IAutoMoviePhysicsMotionPlan {
  /** The film second the motion begins, in. */
  start: number;

  /** The film second it ends, out; `Infinity` for a motion that never settles. */
  end: number;

  /** The motion's named instants in time order. */
  instants: readonly IAutoMovieMotionTrajectory.IPlanInstant[];

  /**
   * The body's frame with its rates at a film second.
   *
   * Reads before `start` and after `end` hold the nearer end at rest.
   *
   * @param t Film seconds.
   * @returns A fresh sample, world metres and radians per second.
   */
  at: (t: number) => IAutoMovieMotionFrameSample;
}
