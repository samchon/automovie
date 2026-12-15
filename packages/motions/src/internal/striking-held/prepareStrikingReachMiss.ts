import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { prepareStrikingHeldDeviation } from "./prepareStrikingHeldDeviation";
import { prepareStrikingHeldGoal } from "./prepareStrikingHeldGoal";

/**
 * Bind the hand fit and measure in metres its largest kept- or working-point
 * error at the decisive posture.
 */
export function prepareStrikingReachMiss(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  back: number,
): (
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  posture: IAutoMovieMotionHumanPosture,
) => number {
  const left: boolean = tool.side === "left";
  const goalOf: ReturnType<typeof prepareStrikingHeldGoal> =
    prepareStrikingHeldGoal(context, tool, back);
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(context.body, tool.side);
  const resolveAt: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const handAt: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    [left ? "leftHand" : "rightHand"],
  );
  const gripAt: ReturnType<typeof prepareFrame> =
    prepareFrame(context.body, tool.side, "grip");
  const hand: number = left
    ? AutoMovieCoreBoneIndex.leftHand
    : AutoMovieCoreBoneIndex.rightHand;
  const strayed: ReturnType<typeof prepareStrikingHeldDeviation> =
    prepareStrikingHeldDeviation(tool, back);
  const bend: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  return (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    posture: IAutoMovieMotionHumanPosture,
  ): number => {
    const arm: IAutoMovieHumanLimbGoal = {
      ...goalOf(frame, bend),
      // The hanging arm remains the named fallback for an unconstrained elbow.
      bend: hang(posture),
    };
    const fittedPose: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolveAt({
        ...posture,
        limbs: {
          ...(posture.limbs.leftLeg === undefined
            ? {}
            : { leftLeg: posture.limbs.leftLeg }),
          ...(posture.limbs.rightLeg === undefined
            ? {}
            : { rightLeg: posture.limbs.rightLeg }),
          ...(left ? { leftArm: arm } : { rightArm: arm }),
        },
      });
    const bones: IAutoMovieResolvedBones = handAt(fittedPose.pose);
    const fitted: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
      point: gripAt(bones).point,
      rotation: bones[hand]!.worldRotation,
    };
    return strayed(fitted, frame);
  };
}
