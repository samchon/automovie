import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanEffectorPointLimit,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { STRIKING_ROLL_LIMITS } from "./STRIKING_ROLL_LIMITS";
import { readStrikingHeldWristOffset } from "./readStrikingHeldWristOffset";

/**
 * Bind the wrist and contact offsets in hand-local metres. For a held prop,
 * add planted limits at two tool points.
 */
export function prepareStrikingHeldGoal(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  back: number,
): (
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  bend: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  const grip: IAutoMovieVector3 = prepareOffset(
    context.body,
    tool.side,
    "grip",
  )().point;
  const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    grip,
    readStrikingHeldWristOffset(tool, back),
  );
  const planted: Pick<IAutoMovieHumanLimbGoal, "limits" | "planted"> =
    tool.prop === undefined
      ? {}
      : {
          limits: [back > 0 ? back : tool.length, 0].map(
            (behind: number): IAutoMovieHumanEffectorPointLimit => ({
              contact: AutoMovieEngineVector3.add(
                grip,
                readStrikingHeldWristOffset(tool, behind),
              ),
              bound: STRIKING_ROLL_LIMITS.MISS,
            }),
          ),
          planted: true,
        };
  return (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    bend: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => ({
    point: AutoMovieEngineVector3.subtract(
      frame.point,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, grip),
    ),
    rotation: frame.rotation,
    bend,
    // The original goal leaves elbow choice to the physical least-strain fit.
    elbow: "strain",
    // Each goal owns its contact and its limits, as the goals it replaces did.
    contact: { ...contact },
    ...(planted.limits === undefined
      ? planted
      : {
          limits: planted.limits.map(
            (
              limit: IAutoMovieHumanEffectorPointLimit,
            ): IAutoMovieHumanEffectorPointLimit => ({
              ...limit,
              contact: { ...limit.contact },
            }),
          ),
          planted: planted.planted,
        }),
  });
}
