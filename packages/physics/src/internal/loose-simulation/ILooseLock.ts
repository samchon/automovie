import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A loose coordinate that keeps its value for a time. */
export interface ILooseLock {
  /** Number of the statement. */
  readonly statement: number;

  /** Number of the coordinate among those of the loose joints. */
  readonly number: number;

  /** Seconds. */
  readonly during: IAutoMovieMotionInterval;
}
