import type { IAutoMovieVector3, IAutoMovieMotionEvent, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * A block or board departure with a resolved first surface crossing.
 */
export interface IEntryFlight {
  /**
   * Seconds spent on the board before release.
   */
  release: number;
  /**
   * Local second at which the leading hands reach the water.
   */
  entry: number;
  /** The hips at the entry event, world metres. */
  entryHips: IAutoMovieVector3;
  /** The entry event on the flight's own clock. */
  event: IAutoMovieMotionEvent;
  /**
   * Pose at the entry event.
   */
  immersed: IAutoMovieMotionHumanPosture;
  /**
   * World velocity of the hips at entry, metres per second.
   */
  velocity: IAutoMovieVector3;
  /**
   * Foot windows on the entered support.
   */
  contacts: readonly IAutoMovieMotionHumanContactWindow[];
  /**
   * Dry and airborne trajectory up to the entry event.
   */
  posture(t: number): IAutoMovieMotionHumanPosture;
}
