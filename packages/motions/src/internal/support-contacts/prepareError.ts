import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Frames } from "./Frames";
import type { Target } from "./Target";

/**
 * World displacement of the named material point to its actual goal.
 */
export function prepareError({
  bone: name,
  point,
  goal,
}: Target): (bones: Frames) => IAutoMovieVector3 {
  const index: number = AutoMovieCoreBoneIndex[name];
  return (bones) => {
    const bone: IAutoMovieResolvedBone = bones[index]!;
    return AutoMovieCoreVector3.subtract(
      goal,
      point === undefined
        ? bone.worldPosition
        : AutoMovieCoreVector3.add(
            bone.worldPosition,
            AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, point),
          ),
    );
  };
}
