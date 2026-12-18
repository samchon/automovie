import type {
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";

/** A tool's contact with the work and the cycles repeated on it. */
export interface IHumanToolStroke {
  /** The contact the cycles start from. */
  goal: IAutoMovieMotionHumanEffectorGoal;

  /** One cycle. */
  stroke: IAutoMovieMotionHumanRepeat.IStroke;

  /** How many cycles. */
  count: number;

  /** Seconds of one cycle; the default repeat pace when absent. */
  cycleSeconds?: number;
}
