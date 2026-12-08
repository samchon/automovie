import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { LEFT } from "../../reference-frames/LEFT";
import { UP } from "../../reference-frames/UP";

/**
 * One arm's contiguous sample: the wrist, the elbow and the wrist's two axes.
 */
export function prepareArmSample(
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => number[] {
  const hand: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const forearm: number = AutoMovieEngineBoneIndex[`${side}LowerArm`];
  return (bones: IAutoMovieResolvedBones): number[] => {
    const wrist: IAutoMovieResolvedBone = bones[hand]!;
    return [
      ...AutoMovieEngineVector3.toTuple(wrist.worldPosition),
      ...AutoMovieEngineVector3.toTuple(bones[forearm]!.worldPosition),
      ...AutoMovieEngineVector3.toTuple(
        AutoMovieEngineQuaternion.rotateVector(wrist.worldRotation, LEFT),
      ),
      ...AutoMovieEngineVector3.toTuple(
        AutoMovieEngineQuaternion.rotateVector(wrist.worldRotation, UP),
      ),
    ];
  };
}
