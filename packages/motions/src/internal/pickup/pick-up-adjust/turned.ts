import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAngleRange,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePickUpAdjustShoulder } from "../../prop-handling/preparePickUpAdjustShoulder";
import { HUMAN_TRUNK_POSE_CHEST } from "../../trunk-pose/HUMAN_TRUNK_POSE_CHEST";
import { prepareHumanTrunkResolve } from "../../trunk-pose/prepareHumanTrunkResolve";
import type { IStance as IPickUpPostureStance } from "../pick-up-posture/IStance";
import type { TurnedRangeBone } from "./TurnedRangeBone";

/*
 * How a standing reach adapts its body before its arm refuses a grip it still
 * misses (`pickUp`): the trunk turns toward the grip, and then one foot takes
 * one adjustment step toward it. Further than one step is a walk, the
 * composition's own.
 */

/**
 * A stance turned toward a grip its arm still misses: the trunk twists on the
 * pelvis toward the grip, the chest and the lumbar spine sharing the turn
 * (`HUMAN_TRUNK_POSE_CHEST`), as far as their axial rotation allows
 * (AutoMovieEngineDefaultHumanoidRom): the least turn that brings the shoulder within the
 * arm of the wrist's place on the grip, or else the turn that brings it
 * nearest. A person whose hand cannot reach a grip turns toward it first.
 * Parameter context: The action's context.
 * Parameter side: The reaching arm.
 * Parameter grip: Where the wrist must go on the grip, world metres.
 * Parameter stance: The stance to turn: the entry's, or the entry lowered.
 * Returns: The turned stance, its turn growing with the share of the way
 * down.
 * When the range-of-motion table gives the chest or the spine
 * no twist.
 */
export function turned(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
  grip: IAutoMovieVector3,
  stance: IPickUpPostureStance,
): IPickUpPostureStance {
  function range(bone: TurnedRangeBone): IAutoMovieAngleRange {
    const twist: IAutoMovieAngleRange | null | undefined =
      AutoMovieEngineDefaultHumanoidRom[bone]?.twist;
    if (twist === null || twist === undefined)
      throw new Error(`The range-of-motion table gives the ${bone} no twist`);
    return twist;
  }
  const chestShare: number = HUMAN_TRUNK_POSE_CHEST;
  const spineShare: number = 1 - HUMAN_TRUNK_POSE_CHEST;
  const chestRange: IAutoMovieAngleRange = range("chest");
  const spineRange: IAutoMovieAngleRange = range("spine");
  const chestHeld: number = stance.posture.joints.chest?.[2] ?? 0;
  const spineHeld: number = stance.posture.joints.spine?.[2] ?? 0;
  // The turn either way the two joints allow with what they hold.
  const most: number = Math.min(
    (chestRange.max - chestHeld) / chestShare,
    (spineRange.max - spineHeld) / spineShare,
  );
  const least: number = Math.max(
    (chestRange.min - chestHeld) / chestShare,
    (spineRange.min - spineHeld) / spineShare,
  );
  function twist(
    posture: IAutoMovieMotionHumanPosture,
    degrees: number,
  ): IAutoMovieMotionHumanPosture {
    if (degrees === 0) return posture;
    const chest: readonly [number, number, number] = posture.joints
      .chest ?? [0, 0, 0];
    const spine: readonly [number, number, number] = posture.joints
      .spine ?? [0, 0, 0];
    return {
      ...posture,
      joints: {
        ...posture.joints,
        chest: [chest[0], chest[1], chest[2] + chestShare * degrees],
        spine: [spine[0], spine[1], spine[2] + spineShare * degrees],
      },
    };
  }
  const shoulder: ReturnType<typeof preparePickUpAdjustShoulder> =
    preparePickUpAdjustShoulder(
      side,
      prepareHumanTrunkResolve(context.body, [`${side}UpperArm`]),
    );
  function far(degrees: number): number {
    return AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        grip,
        shoulder(twist(stance.posture, degrees)),
      ),
    );
  }
  const limit: number =
    context.body.measure.upperArm + context.body.measure.forearm;
  // Out from no turn a degree at a time, either way: the first turn that
  // brings the shoulder within the arm is the least, and a turn past it
  // is never read.
  let best: number = 0;
  let nearest: number = far(0);
  for (
    let step: number = 1;
    nearest > limit && step <= Math.max(most, -least);
    step++
  )
    for (const degrees of [step, -step]) {
      if (nearest <= limit) break;
      if (degrees > most || degrees < least) continue;
      const d: number = far(degrees);
      if (d < nearest) {
        nearest = d;
        best = degrees;
      }
    }
  const turn: number = best;
  return {
    posture: twist(stance.posture, turn),
    at: (
      ratio: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture =>
      twist(stance.at(ratio, projection), turn * ratio),
    lower: (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture =>
      twist(stance.lower(posture, ratio, projection), turn * ratio),
  };
}
