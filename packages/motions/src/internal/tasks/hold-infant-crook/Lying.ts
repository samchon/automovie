import type { IAutoMovieMotionHumanHoldInfant } from "@automovie/interface";

/**
 * A hold that lays the infant along the forearm.
 */
export type Lying = Exclude<IAutoMovieMotionHumanHoldInfant.Hold, "shoulder">;
