import type { IAutoMovieMotionEvent } from "@automovie/interface";

/*
 * The trick ride's schedule.
 */
export namespace humanTrickSchedule {
  /*
   * A second's figure and its transfer's share.
   */
  export interface IAt {
    /*
     * The current figure's index.
     */
    index: number;

    /*
     * The minimum-jerk share of its transfer, 0 to 1.
     */
    ratio: number;
  }

  /*
   * The figures' starts, the ride's length, its cues and its reader.
   */
  export interface ISchedule {
    /*
     * Each figure's start, seconds.
     */
    starts: number[];

    /*
     * The ride's seconds.
     */
    duration: number;

    /*
     * Each figure's cue where its transfer ends.
     */
    events: IAutoMovieMotionEvent[];

    /*
     * The figure and share at a second.
     * Parameter t: Seconds into the ride.
     * Returns: The figure and its transfer's share.
     */
    at(t: number): IAt;
  }
}
