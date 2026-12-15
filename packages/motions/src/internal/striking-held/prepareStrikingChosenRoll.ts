import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanStrikingRoll,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareRefitHumanPosture } from "../body-kinematics/prepareRefitHumanPosture";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanFreedomChoiceChosen } from "../contact-freedom/humanFreedomChoiceChosen";
import { prepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/isHumanMotionAbort";
import type { IStrikingWristReach } from "./prepare-striking-wrist-reach/IStrikingWristReach";
import { prepareStrikingHeldDeviation } from "./prepareStrikingHeldDeviation";
import { prepareStrikingHeldGoal } from "./prepareStrikingHeldGoal";
import { prepareStrikingReachMiss } from "./prepareStrikingReachMiss";
import { prepareStrikingWristReach } from "./prepareStrikingWristReach";

/**
 * Choose within the authored freedoms by physical fit. A named pose refusal
 * excludes its candidate, and so does a frame that stands the wrist beyond the
 * straight arm, which `prepareReachableStrikingRoll` would refuse.
 */
export function prepareStrikingChosenRoll(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  back: number,
): (
  props: Omit<IAutoMovieMotionHumanStrikingRoll.IChoice, "back">,
) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const left: boolean = tool.side === "left";
  const limb: AutoMovieHumanLimb = left ? "leftArm" : "rightArm";
  const other: AutoMovieHumanSide = left ? "right" : "left";
  const handBone: number = left
    ? AutoMovieCoreBoneIndex.leftHand
    : AutoMovieCoreBoneIndex.rightHand;
  const wrist: ReturnType<typeof prepareStrikingWristReach> =
    prepareStrikingWristReach(context, tool);
  const miss: ReturnType<typeof prepareStrikingReachMiss> = prepareStrikingReachMiss(
    context,
    tool,
    back,
  );
  const goalOf: ReturnType<typeof prepareStrikingHeldGoal> =
    prepareStrikingHeldGoal(context, tool, back);
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(context.body, tool.side);
  const resolveBase: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const fitSingle: ReturnType<typeof prepareRefitHumanPosture>["single"][typeof limb] =
    prepareRefitHumanPosture(context.body, { assembled: true }).single[limb];
  const handAt: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    [left ? "leftHand" : "rightHand"],
  );
  const gripAt: ReturnType<typeof prepareFrame> = prepareFrame(
    context.body,
    tool.side,
    "grip",
  );
  const strayed: ReturnType<typeof prepareStrikingHeldDeviation> =
    prepareStrikingHeldDeviation(tool, back);
  const zeroBend: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  return (
    props: Omit<IAutoMovieMotionHumanStrikingRoll.IChoice, "back">,
  ): IAutoMovieMotionHumanStrikingHeld.IHandFrame => {
    const { frame, tried, freedoms, posture } = props;
    // When the posture is fixed across every candidate in this choice, resolve
    // the trunk and legs once here and fit only the active arm per candidate.
    const fixedPose: IAutoMoviePose | undefined =
      typeof posture === "function"
        ? undefined
        : resolveBase({
            ...posture,
            limbs: {
              ...(posture.limbs.leftLeg === undefined
                ? {}
                : { leftLeg: posture.limbs.leftLeg }),
              ...(posture.limbs.rightLeg === undefined
                ? {}
                : { rightLeg: posture.limbs.rightLeg }),
            },
          }).pose;
    const fixedBend: IAutoMovieVector3 | undefined =
      typeof posture === "function" ? undefined : hang(posture);
    return frame(
      humanFreedomChoiceChosen({
        tried,
        freedoms,
        judge: (values: readonly number[]): number[] => {
          const posed: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
            frame(values);
          try {
            const current: IAutoMovieMotionHumanPosture =
              typeof posture === "function" ? posture(posed) : posture;
            const reach: IStrikingWristReach = wrist(posed, current);
            if (reach.distance > reach.limit) return [Infinity];
            if (fixedPose !== undefined && fixedBend !== undefined) {
              const arm: IAutoMovieHumanLimbGoal = {
                ...goalOf(posed, zeroBend),
                bend: fixedBend,
              };
              const fitted: ReturnType<typeof fitSingle> = fitSingle(
                fixedPose,
                arm,
                [other],
                undefined,
                undefined,
                true,
              );
              const bones: IAutoMovieResolvedBones = handAt(
                fitted.success ? fitted.value.pose : fixedPose,
              );
              const fittedFrame: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
                point: gripAt(bones).point,
                rotation: bones[handBone]!.worldRotation,
              };
              return [strayed(fittedFrame, posed)];
            }
            return [miss(posed, current)];
          } catch (error) {
            if (isHumanMotionAbort(error)) return [Infinity];
            throw error;
          }
        },
      }).values,
    );
  };
}
