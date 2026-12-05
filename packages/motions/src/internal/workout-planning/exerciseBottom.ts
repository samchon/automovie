import type { IAutoMovieMotionHumanExercise } from "@automovie/interface";

import type { IDropM } from "./IDropM";
import type { IExerciseBottomResult } from "./IExerciseBottomResult";
import { EXERCISE_THIGH } from "./EXERCISE_THIGH";
import { EXERCISE_SHANK } from "./EXERCISE_SHANK";

/**
 * Hip position relative to the ankles at the bottom, in metres.
 */
export function exerciseBottom(
  m: IDropM,
  depth: IAutoMovieMotionHumanExercise.Depth,
  extent: number = 1,
): IExerciseBottomResult {
  const alpha: number = ((90 - (90 - EXERCISE_THIGH[depth]) * extent) * Math.PI) / 180;
  const radius: number = (m.thigh * Math.cos(alpha)) / m.shank;
  const beta: number = Math.min(
    (EXERCISE_SHANK * Math.PI) / 180,
    Math.asin(Math.max(0, Math.min(1, radius))),
  );
  return {
    height: m.shank * Math.cos(beta) + m.thigh * Math.sin(alpha),
    forward: m.shank * Math.sin(beta) - m.thigh * Math.cos(alpha),
  };
}
