import type { IAutoMovieMotionWindupJoints } from "./IAutoMovieMotionWindupJoints";
import type { IAutoMovieMotionWindupPlace } from "./IAutoMovieMotionWindupPlace";

/**
 * How a body winds up and goes through a target.
 *
 * A wanted speed alone gives a number and no blow, so the movement itself is stated.
 */
export type IAutoMovieMotionWindup = IAutoMovieMotionWindupJoints | IAutoMovieMotionWindupPlace;
