import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

export interface IShareReachKey {
  side: AutoMovieHumanSide;
  time: number;
  before: number;
  after: number;
  goal: IAutoMovieMotionHumanEffectorGoal;
}
