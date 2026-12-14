import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanPostureBones } from "./prepareHumanPostureBones";

/** Resolve one named bone in the current posture. */
export function prepareReferencePostureBone(
  body: IAutoMovieMotionHumanBody,
  name: AutoMovieHumanoidBone,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBone {
  const posed: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieResolvedBones = prepareHumanPostureBones(body, [name]);
  const index: number = AutoMovieCoreBoneIndex[name];
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBone =>
    posed(posture)[index]!;
}
