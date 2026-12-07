import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRide,
} from "@automovie/interface";

/**
 * The ride law's context after the seated entry has been admitted.
 */
export type Context =
  IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>;
