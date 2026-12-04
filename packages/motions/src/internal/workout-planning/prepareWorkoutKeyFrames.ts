import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { exerciseKeyPosed } from "../exercise-keys/exerciseKeyPosed";

/**
 * Own actual key-to-frame observations within one synchronous workout geometry
 * search. A key's posed representation has no limb/digit/rotation goals, but
 * arbitrary key producers may change clinical joints at every trial, so every
 * actual key retains ordinary complete canonical admission.
 * Parameter body: The unchanged canonical body of this pitch or roll search.
 * Parameter requested: Fixed output bone demand; omission preserves the complete
 * map.
 * Returns: A current authored-key reader yielding a fresh raw view with
 * borrowed key joint tuples and a fresh actual bone map; release the reader
 * when this search returns or throws.
 */
export function prepareWorkoutKeyFrames(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): (
  key: IAutoMovieMotionHumanExerciseKey.IKey,
) => IPrepareWorkoutKeyFramesResult2 {
  const frames: IHumanPoseBones = preparePoseBones(body, requested);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    key: IAutoMovieMotionHumanExerciseKey.IKey,
  ): IPrepareWorkoutKeyFramesResult2 => {
    const posture: IAutoMovieMotionHumanPosture = exerciseKeyPosed(key, 0);
    const pose: IAutoMoviePose = resolve(posture).pose;
    return { posture, bones: frames(pose) };
  };
}

/**
 * The record of `IPrepareWorkoutKeyFramesResult2`'s site.
 */
type IPrepareWorkoutKeyFramesResult2 = {
  posture: IAutoMovieMotionHumanPosture;
  bones: IAutoMovieResolvedBones;
};
