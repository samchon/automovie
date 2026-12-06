import type { IAutoMovieMotionHumanRest } from "@automovie/interface";

/**
 * A place a hand moves to.
 */
export type Moved = Exclude<IAutoMovieMotionHumanRest.Place, "side">;
