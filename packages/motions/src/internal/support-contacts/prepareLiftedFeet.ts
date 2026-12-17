import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import type { ICrossing } from "./ICrossing";
import { prepareDirectLegIk } from "./prepareDirectLegIk";

/**
 * Lift free ankles from a solved floor stance, keeping the stance's bend.
 *
 * The toe joint and heel socket share one rigid hindfoot. Rotate their
 * segment by the shortest arc, then translate the toe to its waypoint.
 * The shortest arc preserves the unconstrained twist. Direct closed-form
 * two-bone IK (`ozz-animation` `744eb9d99f`, `IKTwoBoneJob`) resolves each leg
 * when strictly inside ROM and ankle twist tolerance, falling back to full
 * swivel search only when ROM clamping or twist requires it.
 */
export function prepareLiftedFeet(
  body: IAutoMovieMotionHumanBody,
): (
  base: IAutoMovieMotionHumanPosture,
  bones: IAutoMovieResolvedBones,
  feet: readonly ICrossing[],
  goals: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
) => IAutoMovieMotionHumanPosture {
  const directLegIk: ReturnType<typeof prepareDirectLegIk> =
    prepareDirectLegIk(body);
  let resolve: ReturnType<typeof prepareResolveHumanPosture> | undefined;
  return (
    base: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
    feet: readonly ICrossing[],
    goals: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  ): IAutoMovieMotionHumanPosture => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...base.joints };
    const fallbackLimbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    let needsFallback: boolean = false;
    for (const [i, crossing] of feet.entries()) {
      const foot: NonNullable<ICrossing["foot"]> = crossing.foot!;
      const left: boolean = crossing.contact.part === "leftFoot";
      const ankle: IAutoMovieResolvedBone = bones[foot.ankleIndex]!;
      const toe: IAutoMovieVector3 = bones[foot.toesIndex]!.worldPosition;
      const heel: IAutoMovieVector3 = foot.heel(bones[foot.heelIndex]!);
      const next: IAutoMovieVector3 = goals[2 * i]!.goal;
      const turn: IAutoMovieQuaternion = AutoMovieCoreMath.rotationBetween(
        AutoMovieCoreVector3.subtract(heel, toe),
        AutoMovieCoreVector3.subtract(goals[2 * i + 1]!.goal, next),
      );
      const hipPos: IAutoMovieVector3 =
        bones[AutoMovieCoreBoneIndex[left
          ? "leftUpperLeg"
          : "rightUpperLeg"]]!.worldPosition;
      const kneePos: IAutoMovieVector3 =
        bones[AutoMovieCoreBoneIndex[left
          ? "leftLowerLeg"
          : "rightLowerLeg"]]!.worldPosition;
      // Keep the swinging knee pole outside the sagittal midline when lifting
      // from a deep crouch so the swinging shin clears the planted thigh.
      const hipsRot: IAutoMovieQuaternion = bones[AutoMovieCoreBoneIndex.hips]!.worldRotation;
      const bodyLeft: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        hipsRot,
        { x: 1, y: 0, z: 0 },
      );
      const outward: IAutoMovieVector3 = left
        ? bodyLeft
        : AutoMovieCoreVector3.scale(bodyLeft, -1);
      const lateralOffset: number = AutoMovieCoreVector3.dot(
        AutoMovieCoreVector3.subtract(kneePos, hipPos),
        outward,
      );
      const bend: IAutoMovieVector3 =
        lateralOffset < 0.04
          ? AutoMovieCoreVector3.addScaled(
              kneePos,
              outward,
              0.04 - lateralOffset,
            )
          : kneePos;
      const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        next,
        AutoMovieCoreQuaternion.rotateVector(
          turn,
          AutoMovieCoreVector3.subtract(ankle.worldPosition, toe),
        ),
      );
      const rotation: IAutoMovieQuaternion =
        AutoMovieCoreQuaternion.multiply(turn, ankle.worldRotation);
      if (directLegIk(
        left ? "left" : "right",
        bones,
        point,
        rotation,
        bend,
        joints,
      )) {
        joints[left ? "leftToes" : "rightToes"] = [0, 0, 0];
      } else {
        fallbackLimbs[left ? "leftLeg" : "rightLeg"] =
          { point, rotation, bend };
        needsFallback = true;
      }
    }
    if (needsFallback) {
      const pose: IAutoMoviePose = (resolve ??= prepareResolveHumanPosture(body))(
        {
          ...base,
          limbs: fallbackLimbs,
        },
      ).pose;
      for (const limb of ["leftLeg", "rightLeg"] as const) {
        if (fallbackLimbs[limb] === undefined) continue;
        const { chain } = body.chains[limb]!;
        for (const joint of pose.joints)
          if (
            joint.bone === chain.upper ||
            joint.bone === chain.lower ||
            joint.bone === chain.effector
          )
            joints[joint.bone] =
              [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
        // A lifted foot is no longer pressed flat against the floor; relax its toes.
        joints[limb === "leftLeg" ? "leftToes" : "rightToes"] = [0, 0, 0];
      }
    }
    return { ...base, joints };
  };
}
