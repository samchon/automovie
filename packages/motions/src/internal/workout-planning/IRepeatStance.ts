import type {
  IAutoMovieMotionHumanWorkoutLoad,
  IAutoMovieMotionManner,
} from "@automovie/interface";

/** The occurrence's choices over a row. */
export interface IRepeatStance {
  /** Whole repetitions; the row's own when absent. */
  count?: number;

  /** Seconds each held arrival lasts; the row's own when absent. */
  hold?: number;

  /** Keep the last pose through the end. */
  stay?: boolean;

  /** Tempo of the moves and scale of the holds. */
  manner?: IAutoMovieMotionManner;

  /** The prop a hand already holds. */
  load?: Pick<IAutoMovieMotionHumanWorkoutLoad.IParams, "prop" | "hand">;

  /**
   * Do a row authored for the right side on the left: every key and every
   * bearing foot reflected through the body's midplane.
   */
  mirrored?: boolean;
}
