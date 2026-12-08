import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkFoot,
} from "@automovie/interface";

/**
 * The two scheduled feet at an action second.
 */
export type Feet = Record<
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkFoot.IScheduled
>;
