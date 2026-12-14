import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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

/**
 * Lift free ankles from a solved floor stance, keeping the stance's bend.
 *
 * The toe joint and heel socket share one rigid hindfoot. Rotate their
 * segment by the shortest arc, then translate the toe to its waypoint.
 * The shortest arc preserves the unconstrained twist. The existing two-bone
 * solver resolves the corresponding ankle and knee (ozz-animation 744eb9d9,
 * IKTwoBoneJob). Joint limits and every contact are checked on the result
 * by the same support key that would otherwise fit the whole body.
 */
export function prepareLiftedFeet(
  body: IAutoMovieMotionHumanBody,
): (
  base: IAutoMovieMotionHumanPosture,
  bones: IAutoMovieResolvedBones,
  feet: readonly ICrossing[],
  goals: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
) => IAutoMovieMotionHumanPosture {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    base: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
    feet: readonly ICrossing[],
    goals: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  ): IAutoMovieMotionHumanPosture => {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const [i, crossing] of feet.entries()) {
      const foot: NonNullable<ICrossing["foot"]> = crossing.foot!;
      const left: boolean = crossing.contact.part === "leftFoot";
      const ankle: IAutoMovieResolvedBone = bones[foot.ankleIndex]!;
      const toe: IAutoMovieVector3 = bones[foot.toesIndex]!.worldPosition;
      const heel: IAutoMovieVector3 = foot.heel(bones[foot.heelIndex]!);
      const next: IAutoMovieVector3 = goals[2 * i]!.goal;
      const turn: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
        AutoMovieEngineVector3.subtract(heel, toe),
        AutoMovieEngineVector3.subtract(goals[2 * i + 1]!.goal, next),
      );
      const hipPos: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex[left
          ? "leftUpperLeg"
          : "rightUpperLeg"]]!.worldPosition;
      const kneePos: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex[left
          ? "leftLowerLeg"
          : "rightLowerLeg"]]!.worldPosition;
      // Keep the swinging knee pole outside the sagittal midline when lifting
      // from a deep crouch so the swinging shin clears the planted thigh.
      const hipsRot: IAutoMovieQuaternion = bones[AutoMovieEngineBoneIndex.hips]!.worldRotation;
      const bodyLeft: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        hipsRot,
        { x: 1, y: 0, z: 0 },
      );
      const outward: IAutoMovieVector3 = left
        ? bodyLeft
        : AutoMovieEngineVector3.scale(bodyLeft, -1);
      const lateralOffset: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(kneePos, hipPos),
        outward,
      );
      const bend: IAutoMovieVector3 =
        lateralOffset < 0.04
          ? AutoMovieEngineVector3.addScaled(
              kneePos,
              outward,
              0.04 - lateralOffset,
            )
          : kneePos;
      limbs[left ? "leftLeg" : "rightLeg"] = {
        point: AutoMovieEngineVector3.add(
          next,
          AutoMovieEngineQuaternion.rotateVector(
            turn, AutoMovieEngineVector3.subtract(ankle.worldPosition, toe),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(turn, ankle.worldRotation),
        bend,
      };
    }
    const pose: IAutoMoviePose = resolve({ ...base, limbs }).pose;
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...base.joints };
    for (const limb of ["leftLeg", "rightLeg"] as const) {
      if (limbs[limb] === undefined) continue;
      const { chain } = body.chains[limb]!;
      for (const joint of pose.joints)
        if (joint.bone === chain.upper || joint.bone === chain.lower || joint.bone === chain.effector)
          joints[joint.bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
      // A lifted foot is no longer pressed flat against the floor; relax its toes.
      joints[limb === "leftLeg" ? "leftToes" : "rightToes"] = [0, 0, 0];
    }
    return { ...base, joints };
  };
}
