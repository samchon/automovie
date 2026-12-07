import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { originOf } from "./originOf";

/**
 * Observe one candidate's part-origin frames without a goal or offset
 * substitution.
 */
export function preparePinnedMany(
  body: IAutoMovieMotionHumanBody,
  parts: readonly IAutoMovieMotionHumanSupport.Part[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3[] {
  if (parts.length === 0) return (): IAutoMovieVector3[] => [];
  const requested: readonly AutoMovieHumanoidBone[] = parts.map(originOf);
  const indices: readonly number[] = requested.map(
    (bone: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[bone],
  );
  const bonesOf: IHumanPoseBones = preparePoseBones(body, requested);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  return (posture) => {
    const bones: IAutoMovieResolvedBones = bonesOf(resolve(posture).pose);
    return indices.map(
      (index: number): IAutoMovieVector3 => bones[index]!.worldPosition,
    );
  };
}
