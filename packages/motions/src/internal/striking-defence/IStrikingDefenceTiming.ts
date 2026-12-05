import type { AutoMovieHumanoidRegion, IAutoMovieMotionHumanPlacedAction } from "@automovie/interface";

/** The authored movement, hold and recovery times of a staged defence. */
export interface IStrikingDefenceTiming {
  /**
   * The struck region.
   */
  region: AutoMovieHumanoidRegion;

  /**
   * The strike.
   */
  attack: IAutoMovieMotionHumanPlacedAction;

  /**
   * The movement's start.
   */
  begin: number;

  /**
   * The movement's duration.
   */
  movement: number;

  /**
   * When the return starts.
   */
  hold: number;

  /**
   * The return's duration.
   */
  recovery: number;

  /**
   * The whole defence's end.
   */
  end: number;

  /**
   * Film second the defender reads the strike.
   */
  read: number;
}
