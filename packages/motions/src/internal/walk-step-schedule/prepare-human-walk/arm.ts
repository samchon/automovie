import { type AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../../prepared-tracks/prepareHumanJointTrack";
import type { IHumanWalkPlan } from "../../walk-footprints/IHumanWalkPlan";
import type { IHumanWalkStep } from "../../walk-footprints/IHumanWalkStep";
import { ELBOW } from "./ELBOW";
import { ELBOW_SWING } from "./ELBOW_SWING";
import { SHOULDER } from "./SHOULDER";

/**
 * An arm's swing against the legs, from the entry's angles to the relaxed
 * ones: the shoulder 15 degrees either way and the elbow 22.5 and 7.5 about it
 * (Perry and Burnfield).
 */
export function arm(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanWalkPlan,
  arms: Pick<IAutoMovieMotionHumanStep.IMeasureLocomote, "armSwing" | "elbows">,
  side: AutoMovieHumanSide,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const { relaxed } = context.body;
  const { joints } = context.entry.posture;
  const moving: readonly IHumanWalkStep[] = plan.steps.slice(0, -1);
  const swing: number = arms.armSwing ?? 1;
  function track(
    bone: AutoMovieHumanoidBone,
    hung: readonly [number, number, number],
    entered: readonly [number, number, number] | undefined,
    shoulder: boolean,
  ): IAutoMovieMotionHumanPreparedJoint {
    const [flexion, abduction, twist] = entered ?? hung;
    const spread: number = hung[1] + (shoulder ? (arms.elbows ?? 0) : 0);
    const curve: IAutoMovieMotionHumanPreparedJoint = prepareHumanJointTrack({
      start,
      end,
      bone,
      blend: "replace",
      angles: [
        {
          type: "stop",
          time: start,
          value: { x: flexion, y: abduction, z: twist },
        },
        ...moving.map(
          (
            step: IHumanWalkStep,
          ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const ahead: number = swing * (step.side === side ? -1 : 1);
            return {
              type: "pass",
              time: start + step.lands,
              value: {
                x: shoulder
                  ? hung[0] + SHOULDER * ahead
                  : ELBOW + ELBOW_SWING * ahead,
                y: spread,
                z: hung[2],
              },
            };
          },
        ),
        {
          type: "stop",
          time: start + plan.end,
          value: { x: hung[0], y: hung[1], z: hung[2] },
        },
      ],
    });
    return { ...curve, driven: false };
  }
  return side === "left"
    ? [
        track(
          "leftUpperArm",
          relaxed.leftUpperArm ?? [0, 0, 0],
          joints.leftUpperArm,
          true,
        ),
        track(
          "leftLowerArm",
          relaxed.leftLowerArm ?? [0, 0, 0],
          joints.leftLowerArm,
          false,
        ),
      ]
    : [
        track(
          "rightUpperArm",
          relaxed.rightUpperArm ?? [0, 0, 0],
          joints.rightUpperArm,
          true,
        ),
        track(
          "rightLowerArm",
          relaxed.rightLowerArm ?? [0, 0, 0],
          joints.rightLowerArm,
          false,
        ),
      ];
}
