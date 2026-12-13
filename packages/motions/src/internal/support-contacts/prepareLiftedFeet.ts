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
      limbs[left ? "leftLeg" : "rightLeg"] = {
        point: AutoMovieEngineVector3.add(
          next,
          AutoMovieEngineQuaternion.rotateVector(
            turn, AutoMovieEngineVector3.subtract(ankle.worldPosition, toe),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(turn, ankle.worldRotation),
        bend: bones[AutoMovieEngineBoneIndex[left ? "leftLowerLeg" : "rightLowerLeg"]]!.worldPosition,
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
