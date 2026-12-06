import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";

/**
 * Seat travel evaluated against the original action-local balance window.
 */
export interface ISeatTrajectory {
  clock: IAutoMovieMotionClock;
  window: IAutoMovieMotionHumanBalance.Window;
  travel: (t: number) => number;
}
