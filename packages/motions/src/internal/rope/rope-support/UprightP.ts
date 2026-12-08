import type {
  IAutoMovieMotionHumanRopeClimb,
  IAutoMovieMotionHumanRopeDescend,
} from "@automovie/interface";

/**
 * The climb or the descent `upright` takes.
 */
export type UprightP =
  | IAutoMovieMotionHumanRopeClimb
  | IAutoMovieMotionHumanRopeDescend;
