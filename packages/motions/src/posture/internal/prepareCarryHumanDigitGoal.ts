import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanDigitCarried } from "./IHumanDigitCarried";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/*
 * A goal's point and normal carried from a bone's posed frame into the world.
 */
export function prepareCarryHumanDigitGoal(
  body: IAutoMovieMotionHumanBody,
): (
  pose: IAutoMoviePose,
  bone: AutoMovieHumanoidBone,
  goal: IAutoMovieHumanDigitGoal,
) => IHumanDigitCarried {
  return (
    pose: IAutoMoviePose,
    bone: AutoMovieHumanoidBone,
    goal: IAutoMovieHumanDigitGoal,
  ): IHumanDigitCarried => {
    const placed: IAutoMovieResolvedBone = preparePoseBones(body, [bone])(pose)[
    AutoMovieEngineBoneIndex[bone]
  ]!;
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
  };
}
