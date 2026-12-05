import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";

/** Prepare the body shape arched over the high-jump bar. */
export function prepareHighJumpArch(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return prepareExerciseKeyFrom(body)(
    { spine: [-25, 0, 0], chest: [-20, 0, 0], neck: -30 },
    { hip: -20, knee: 80, ankle: -20, shoulder: 10, raise: 15, elbow: 20 },
  );
}
