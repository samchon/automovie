import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRide,
  IAutoMovieMotionPropHold,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { humanHeldGrip } from "../../../compose/internal/humanHeldGrip";
import { humanHeldHold } from "../../../compose/internal/humanHeldHold";
import { motionHumanHeld } from "../../../compose/internal/motionHumanHeld";
import { prepareHumanArmAnglesAngles } from "../../../compose/internal/prepareHumanArmAnglesAngles";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import type { IHeldRideArmsKept } from "./IHeldRideArmsKept";

/*
 * Keep each hand that holds a prop and takes none of the ride's grips.
 * Parameter context: The ride's context.
 * Returns: The posture and the records that keep the props held.
 */
export function HeldRideArms(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
): IHeldRideArmsKept {
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  let joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints;
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  const holds: IAutoMovieMotionPropHold[] = [];
  for (const side of [
    "left",
    "right",
  ] as const satisfies readonly AutoMovieHumanSide[]) {
    const left: boolean = side === "left";
    const prop: string | undefined = context.entry.holds[side];
    if (
      prop === undefined ||
      (left ? context.params.hands?.left : context.params.hands?.right) !==
        undefined
    )
      continue;
    const chain: readonly AutoMovieHumanoidBone[] = left
      ? ["leftLowerArm", "leftHand"]
      : ["rightLowerArm", "rightHand"];
    const shown: IAutoMovieResolvedBones = preparePoseBones(
      context.body,
      chain,
    )(context.entry.pose);
    const wrist: IAutoMovieResolvedBone =
      shown[
        left
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand
      ]!;
    const goal: IAutoMovieHumanLimbGoal = {
      point: wrist.worldPosition,
      rotation: wrist.worldRotation,
      bend: shown[
        left
          ? AutoMovieEngineBoneIndex.leftLowerArm
          : AutoMovieEngineBoneIndex.rightLowerArm
      ]!.worldPosition,
    };
    if (left) limbs.leftArm = goal;
    else limbs.rightArm = goal;
    const angles: IAutoMovieMotionHumanArmAngles.IAngles =
      prepareHumanArmAnglesAngles(side)(context.entry.pose);
    joints = { ...joints, ...angles.fingers };
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      side,
      prop,
    );
    contacts.push(humanHeldGrip(held));
    holds.push(humanHeldHold(context, held));
  }
  return {
    posture: holds.length === 0 ? posture : { ...posture, limbs, joints },
    contacts,
    holds,
  };
}

export type { IHeldRideArmsKept } from "./IHeldRideArmsKept";
