import type { IAutoMovieMotionHumanThrowObjectForm } from "@automovie/interface";

/**
 * Windup seconds by style (provisional).
 */
export const WINDUP: Readonly<
  Record<IAutoMovieMotionHumanThrowObjectForm.Style, number>
> = {
  overarm: 0.5,
  underarm: 0.45,
  toss: 0.35,
  windmill: 0.64,
  cricket: 0.42,
  bowling: 0.58,
  rugby: 0.3,
  gridironPass: 0.45,
  gridironSnap: 0.24,
};
