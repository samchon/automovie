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
import { prepareStrikingTrunkBones } from "../striking-body/prepareStrikingTrunkBones";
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
  const directBones = prepareStrikingTrunkBones(body, requested);
  let bonesOf: IHumanPoseBones | undefined;
  let resolve: ReturnType<typeof prepareResolveHumanPosture> | undefined;
  return (posture) => {
    const hasLimbs: boolean =
      posture.limbs.leftLeg !== undefined ||
      posture.limbs.rightLeg !== undefined ||
      posture.limbs.leftArm !== undefined ||
      posture.limbs.rightArm !== undefined;
    const bones: IAutoMovieResolvedBones = hasLimbs
      ? (bonesOf ??= preparePoseBones(body, requested))(
          (resolve ??= prepareResolveHumanPosture(body, requested))(posture).pose,
        )
      : directBones(posture);
    return indices.map(
      (index: number): IAutoMovieVector3 => bones[index]!.worldPosition,
    );
  };
}
