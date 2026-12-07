import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";

/**
 * A karate block's chamber: the fists at the hips, the blocking arm folded
 * across.
 * Parameter body: The body.
 * Returns: The chamber's exercise key.
 */
export function karateBlockChamber(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return prepareExerciseKeyFrom(body)(
    {},
    { shoulder: -10, elbow: 90 },
    {},
    { shoulder: 60, raise: 0, elbow: 140 },
  );
}
