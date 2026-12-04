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

import { HumanHand } from "../../posture/internal/HumanHand";
import { StrikingRoll } from "./StrikingRoll";

/*
 * The held tool's original rigid wrist goal and fixed hand-local task geometry.
 */
export namespace StrikingHeldGoal {
  /*
   * The arm goal that holds a tool at a hand frame: the wrist the grip's offset
   * back from the held point, the contact the tool's tip drawn `back` along its
   * axis from the grip, and for a prop two planted limits, at the drawn point
   * (or the tool's length) and at the tip, within `StrikingRoll.MISS`.
   * Parameter context: The action's context.
   * Parameter tool: The held tool.
   * Parameter back: How far the contact is drawn back along the axis, metres.
   * Returns: A reader of the goal at a held point, the hand's attitude and the
   * elbow's bend direction.
   */
  export function prepare(
    context: Pick<IAutoMovieMotionHumanActionContext, "body">,
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    back: number,
  ): (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    bend: IAutoMovieVector3,
  ) => IAutoMovieHumanLimbGoal {
    const grip: IAutoMovieVector3 = HumanHand.prepareOffset(
      context.body,
      tool.side,
      "grip",
    )().point;
    const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      grip,
      offset(tool, back),
    );
    const planted: Pick<IAutoMovieHumanLimbGoal, "limits" | "planted"> =
      tool.prop === undefined
        ? {}
        : {
            limits: [back > 0 ? back : tool.length, 0].map(
              (behind: number): IAutoMovieHumanEffectorPointLimit => ({
                contact: AutoMovieEngineVector3.add(grip, offset(tool, behind)),
                bound: StrikingRoll.MISS,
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

  /*
   * A kept tool point relative to its grip socket, in hand-local metres.
   */
  export function offset(
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    back: number,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      tool.tip,
      AutoMovieEngineVector3.scale(tool.axis, back),
    );
  }
}
