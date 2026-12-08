import type { IAutoMovieVector3 } from "@automovie/interface";

import { predict } from "./predict";

/**
 * The target's point predicted at contact from one observation: its point
 * then plus its velocity (a backward difference over one step) times the time
 * left.
 * Parameter aim: The target's point at a film second.
 * Parameter impact: The contact second.
 * Parameter step: The difference step, seconds.
 * Returns: A reader of the point, world metres, from the observation time.
 */
export function preparePredict(
  aim: (t: number) => IAutoMovieVector3,
  impact: number,
  step: number,
): (t: number) => IAutoMovieVector3 {
  return (t: number): IAutoMovieVector3 =>
    predict(aim(t), aim(t - step), Math.max(0, impact - t) / step);
}
