import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { STRIKING_ROLL_LIMITS } from "./STRIKING_ROLL_LIMITS";
import { prepareStrikingReachMiss } from "./prepareStrikingReachMiss";
import { prepareStrikingRollShoulder } from "./prepareStrikingRollShoulder";

/**
 * Admit a decisive tool frame only within straight-arm reach and the fitted 10
 * mm point bound.
 */
export function prepareReachableStrikingRoll(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  back: number,
  fix: string,
): (
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  posture: IAutoMovieMotionHumanPosture,
) => void {
  const grip: IAutoMovieVector3 = prepareOffset(
    context.body,
    tool.side,
    "grip",
  )().point;
  const limit: number =
    context.body.measure.upperArm + context.body.measure.forearm;
  const shoulder: ReturnType<typeof prepareStrikingRollShoulder> = prepareStrikingRollShoulder(
    context,
    tool.side,
  );
  const miss: ReturnType<typeof prepareStrikingReachMiss> = prepareStrikingReachMiss(
    context,
    tool,
    back,
  );
  return (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    posture: IAutoMovieMotionHumanPosture,
  ): void => {
    const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      frame.point,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, grip),
    );
    const distance: number = AutoMovieEngineVector3.distance(
      wrist,
      shoulder(posture),
    );
    if (distance > limit)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "target",
        value: distance,
        feasible: { kind: "range", minimum: 0, maximum: limit, unit: "m" },
        reason: `the ${tool.side} wrist would be ${distance.toFixed(3)} m from its shoulder, beyond the arm's ${limit.toFixed(3)} m DIAG wrist=${JSON.stringify(wrist)} shoulder=${JSON.stringify(shoulder(posture))} point=${JSON.stringify(frame.point)} root=${JSON.stringify(posture.root)} grip=${JSON.stringify(grip)}`,
        fix,
      });
    const missed: number = miss(frame, posture);
    if (missed > STRIKING_ROLL_LIMITS.MISS)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "grasp",
        value: missed,
        feasible: { kind: "range", minimum: 0, maximum: STRIKING_ROLL_LIMITS.MISS, unit: "m" },
        reason: `as the ${tool.side} hand holds ${tool.prop ?? "nothing"}, the arm cannot turn it to this pose: fitted, it leaves the tool ${(missed * 1000).toFixed(0)} mm from where the pose asks it, with the wrist at ${((100 * distance) / limit).toFixed(0)} percent of the arm's length from the shoulder`,
        fix: "take the tool by a grasp made for this use (pickUp's `use`), stand so the stroke runs nearer the arm's own line, or choose another stroke",
      });
  };
}
