import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { HumanMountRider } from "./HumanMountRider";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * The wrists as the posture shows them, before either grip is assigned: an arm
 * the posture already places, such as a hand resting on a thigh, starts from
 * there. A hand whose arm goal the posture gives in the world, turned, is where
 * that goal puts it, the wrist on its point turned to its rotation, the arm
 * fit's own closed-form answer, so no read fits that arm again; the others are
 * read off the posture resolved without those arms.
 */
export function HumanMountRiderFreeHands(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  requested: readonly AutoMovieHumanoidBone[],
): readonly (HumanMountRider.IFree | undefined)[] {
  const out: (HumanMountRider.IFree | undefined)[] = [];
  const rest: AutoMovieHumanoidBone[] = [];
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  for (const bone of requested) {
    const arm: FreeHandsArm = bone.startsWith("left") ? "leftArm" : "rightArm";
    const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[arm];
    if (
      goal !== undefined &&
      goal.on === undefined &&
      goal.rotation !== undefined
    ) {
      out[AutoMovieEngineBoneIndex[bone]] = {
        position: goal.point,
        rotation: goal.rotation,
        pole: goal.bend,
      };
      delete limbs[arm];
    } else if (!rest.includes(bone)) rest.push(bone);
  }
  if (rest.length === 0) return out;
  const elbows: AutoMovieHumanoidBone[] = [
    ...rest,
    ...rest.map(
      (bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone =>
        bone.startsWith("left") ? "leftLowerArm" : "rightLowerArm",
    ),
  ];
  const bones: IAutoMovieResolvedBones = poseBones(
    body,
    resolveHumanPosture(body, { ...posture, limbs }, undefined, undefined, rest)
      .pose,
    elbows,
  );
  for (const bone of rest) {
    const found: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex[bone]]!;
    const elbow: IAutoMovieResolvedBone | undefined =
      bones[
        AutoMovieEngineBoneIndex[
          bone.startsWith("left") ? "leftLowerArm" : "rightLowerArm"
        ]
      ];
    out[AutoMovieEngineBoneIndex[bone]] = {
      position: found.worldPosition,
      rotation: found.worldRotation,
      ...(elbow === undefined ? {} : { pole: elbow.worldPosition }),
    };
  }
  return out;
}

/*
 * The alternatives of `FreeHandsArm`'s site.
 */
type FreeHandsArm = "leftArm" | "rightArm";
