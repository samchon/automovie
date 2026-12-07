import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const index: number = AutoMovieEngineBoneIndex[name];
  return (bones) => {
    const bone: IAutoMovieResolvedBone = bones[index]!;
    return AutoMovieEngineVector3.subtract(
      goal,
      point === undefined
        ? bone.worldPosition
        : AutoMovieEngineVector3.add(
            bone.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, point),
          ),
    );
  };
}
