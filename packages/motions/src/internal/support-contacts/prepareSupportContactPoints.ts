import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import type { ISupportContactPoint } from "./ISupportContactPoint";
import type { ITargetPoint } from "./ITargetPoint";
import type { SupportContactForm } from "./SupportContactForm";
import { prepareSupportContactForm } from "./prepareSupportContactForm";

/**
 * Prepare the exact local contact datums and demanded frames for fixed
 * contacts/targets on one unchanged body. Each returned read observes its
 * actual current posture; no achieved point or pose is prepared here.
 * Parameter body: The unchanged body/surfaces/rig.
 * Parameter contacts: Fixed ordered contact/target pairs, including null floor
 * places.
 * Returns: A fresh-point reader of a posture, in the contacts' order.
 */
export function prepareSupportContactPoints(
  body: IAutoMovieMotionHumanBody,
  contacts: readonly ISupportContactPoint[],
): (
  posture: IAutoMovieMotionHumanPosture,
  displayed?: IAutoMoviePose,
) => IAutoMovieVector3[] {
  if (contacts.length === 0) return (): IAutoMovieVector3[] => [];
  const form: SupportContactForm = prepareSupportContactForm(body, false);
  const targets: readonly ITargetPoint[] = contacts.map(
    (item: ISupportContactPoint): ITargetPoint => {
      const target: IAutoMovieMotionHumanBodyFitTypes.ITarget = form(
        item.contact,
      )(item.at).target;
      return {
        bone: target.bone,
        index: AutoMovieCoreBoneIndex[target.bone],
        point: target.point ?? { x: 0, y: 0, z: 0 },
      };
    },
  );
  const requested: readonly AutoMovieHumanoidBone[] = targets.map(
    ({ bone }: ITargetPoint): AutoMovieHumanoidBone => bone,
  );
  const frames: IHumanPoseBones = preparePoseBones(body, requested);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  let resolve: ReturnType<typeof prepareResolveHumanPosture> | undefined;
  return (
    posture: IAutoMovieMotionHumanPosture,
    displayed?: IAutoMoviePose,
  ): IAutoMovieVector3[] => {
    const hasLimbs: boolean =
      posture.limbs.leftLeg !== undefined ||
      posture.limbs.rightLeg !== undefined ||
      posture.limbs.leftArm !== undefined ||
      posture.limbs.rightArm !== undefined;
    const bones: IAutoMovieResolvedBones = frames(
      displayed ??
        (hasLimbs
          ? (resolve ??= prepareResolveHumanPosture(body, requested))(posture).pose
          : assemble(posture).pose),
    );
    return targets.map(({ index, point }: ITargetPoint): IAutoMovieVector3 => {
      const bone: IAutoMovieResolvedBone = bones[index]!;
      return AutoMovieCoreVector3.add(
        bone.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, point),
      );
    });
  };
}
