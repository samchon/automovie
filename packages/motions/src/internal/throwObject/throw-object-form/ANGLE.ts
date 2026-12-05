import type { IAutoMovieMotionHumanThrowObjectForm } from "@automovie/interface";

/**
 * Release angle above the horizontal by style, degrees (provisional).
 */
export const ANGLE: Readonly<
  Record<IAutoMovieMotionHumanThrowObjectForm.Style, number>
> = {
  overarm: 20,
  underarm: 40,
  toss: 50,
  windmill: 2,
  cricket: -4,
  bowling: -1,
  rugby: 18,
  gridironPass: 17,
  gridironSnap: 22,
};
