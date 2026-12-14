import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import type { IStrikingWristReach } from "./prepare-striking-wrist-reach/IStrikingWristReach";
import { prepareStrikingRollShoulder } from "./prepareStrikingRollShoulder";

/**
 * Bind the hand's grip offset and the arm's straight length, then read where a
 * decisive tool frame stands the wrist against its shoulder. The choice of a
 * frame (`prepareStrikingChosenRoll`) and its admission
 * (`prepareReachableStrikingRoll`) judge the wrist by this one reading, so a
 * frame the admission refuses is never chosen.
 */
export function prepareStrikingWristReach(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
): (
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  posture: IAutoMovieMotionHumanPosture,
) => IStrikingWristReach {
  const grip: IAutoMovieVector3 = prepareOffset(
    context.body,
    tool.side,
    "grip",
  )().point;
  const limit: number =
    context.body.measure.upperArm + context.body.measure.forearm;
  const shoulder: ReturnType<typeof prepareStrikingRollShoulder> =
    prepareStrikingRollShoulder(context, tool.side);
  return (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    posture: IAutoMovieMotionHumanPosture,
  ): IStrikingWristReach => ({
    distance: AutoMovieCoreVector3.distance(
      AutoMovieCoreVector3.subtract(
        frame.point,
        AutoMovieCoreQuaternion.rotateVector(frame.rotation, grip),
      ),
      shoulder(posture),
    ),
    limit,
  });
}
