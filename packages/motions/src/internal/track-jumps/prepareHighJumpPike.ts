import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";

/** Prepare the closing body shape after the high-jump arch. */
export function prepareHighJumpPike(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return prepareExerciseKeyFrom(body)(
    { spine: [10, 0, 0], neck: 30 },
    { hip: 80, knee: 10, ankle: -20, shoulder: 10, raise: 15, elbow: 20 },
  );
}
