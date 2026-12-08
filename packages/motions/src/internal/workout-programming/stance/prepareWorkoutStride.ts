import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { readWorkoutSplitStanceAngle } from "./readWorkoutSplitStanceAngle";

/**
 * Prepare a split stance beneath a pitched trunk.
 *
 * The straight left leg leans back by `back` degrees from vertical. The right
 * shank stays upright.
 */
export function prepareWorkoutStride(
  body: IAutoMovieMotionHumanBody,
  back: number,
  trunk: IAutoMovieMotionHumanExerciseKey.ITrunk,
  arms: IAutoMovieMotionHumanExerciseKey.ILimb,
): IAutoMovieMotionHumanExerciseKey.IKey {
  const front: number = readWorkoutSplitStanceAngle(body, back);
  const pitch: number = trunk.pitch ?? 0;
  return prepareExerciseKeyFrom(body)(
    trunk,
    arms,
    { hip: pitch - back, ankle: back },
    { hip: pitch + front, knee: front },
  );
}
