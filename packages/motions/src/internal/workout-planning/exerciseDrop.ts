import type { IAutoMovieMotionHumanExercise } from "@automovie/interface";

import type { IDropM } from "./IDropM";
import { exerciseBottom } from "./exerciseBottom";

/**
 * The hips' drop of a squat to a depth.
 * Parameter m: The body's measure.
 * Parameter depth: The depth.
 * Returns: Metres.
 */
export function exerciseDrop(
  m: IDropM,
  depth: IAutoMovieMotionHumanExercise.Depth,
): number {
  return m.thigh + m.shank - exerciseBottom(m, depth).height;
}
