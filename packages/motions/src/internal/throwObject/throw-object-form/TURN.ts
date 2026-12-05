import type { IAutoMovieMotionHumanThrowObjectForm } from "@automovie/interface";

/**
 * The trunk's turn toward the throwing side in the windup, degrees
 * (provisional).
 */
export const TURN: Readonly<
  Record<IAutoMovieMotionHumanThrowObjectForm.Style, number>
> = {
  overarm: 40,
  underarm: 20,
  toss: 10,
  windmill: 31,
  cricket: 30,
  bowling: 19,
  rugby: 30,
  gridironPass: 35,
  gridironSnap: 0,
};
