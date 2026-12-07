import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import type { Moved } from "./Moved";

/**
 * One hand that moves: its side, its place and its goal.
 */
export interface IMove {
  side: AutoMovieHumanSide;
  place: Moved;
  goal: IAutoMovieMotionHumanEffectorGoal;
}
