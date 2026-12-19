import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSideRule,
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
   * The side that works a row authored for the right, or what decides it; on
   * the left every key and every bearing foot is reflected through the body's
   * midplane. The row as authored when absent.
   */
  side?: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule;
}
