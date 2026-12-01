import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { poseBones } from "./poseBones";
import type { IHumanDigitCarried } from "./IHumanDigitCarried";

/*
 * A goal's point and normal carried from a bone's posed frame into the world.
 */
export function carryHumanDigitGoal(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  bone: AutoMovieHumanoidBone,
  goal: IAutoMovieHumanDigitGoal,
  prepared: IAutoMoviePoseResolution,
): IHumanDigitCarried {
  const placed: IAutoMovieResolvedBone = poseBones(
    body,
    pose,
    prepared,
    new Set([bone]),
  ).get(bone)!;
  return {
    point: AutoMovieEngineVector3.add(
      placed.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        placed.worldRotation,
        goal.point,
      ),
    ),
    ...(goal.normal === undefined
      ? {}
      : {
          normal: AutoMovieEngineQuaternion.rotateVector(
            placed.worldRotation,
            goal.normal,
          ),
        }),
  };
}
