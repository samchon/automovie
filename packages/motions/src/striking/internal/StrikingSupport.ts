import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { StrikingHeld } from "./StrikingHeld";

/*
 * The other hand's goal on a tool held in both hands, shared by a stroke, its
 * decisive-pose judgement and the demands an earlier grasp must hold. A support
 * hand being replanned is judged at its new goal, not left as an obstacle at
 * the previous action's handle.
 */
export namespace StrikingSupport {
  /*
   * The supporting hand on the tool at a frame of the holding hand: it grips
   * where the support's offset lies along the tool's axis, its edge and their
   * cross product, in the hand's frame, from the held point.
   * Parameter body: The body.
   * Parameter tool: The held tool.
   * Returns: A reader of the other arm's goal, with its elbow left to the fit,
   * at the body beneath the hands, the holding hand's grip frame, world, and
   * the other handle in the tool's own axis-edge basis.
   */
  export function prepareGoal(
    body: IAutoMovieMotionHumanBody,
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    support: IAutoMovieMotionHumanStrikingBlade.ISupport,
  ) => IAutoMovieHumanLimbGoal {
    const other: AutoMovieHumanSide = tool.side === "left" ? "right" : "left";
    const bare: IAutoMovieMotionHumanStrikingHeld.ITool = StrikingHeld.bare(
      body,
      other,
    );
    const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
      AutoMovieMotionHumanBend.prepareHang(body, other);
    const goal: ReturnType<typeof prepareHumanArmTargetGoal> =
      prepareHumanArmTargetGoal(body, other);
    const hand: ReturnType<typeof StrikingHeld.prepareHandOffset> =
      StrikingHeld.prepareHandOffset(bare, 0);
    return (
      posture: IAutoMovieMotionHumanPosture,
      frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      support: IAutoMovieMotionHumanStrikingBlade.ISupport,
    ): IAutoMovieHumanLimbGoal => {
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        tool.axis,
      );
      const edge: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        tool.edge,
      );
      const along: boolean = support.handle === "axis";
      const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        frame.point,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(axis, support.offset.x),
            AutoMovieEngineVector3.scale(edge, support.offset.y),
          ),
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.cross(axis, edge),
            support.offset.z,
          ),
        ),
      );
      return {
        ...goal({
          surface: "grip",
          shape: "fist",
          ...hand(along ? axis : edge, along ? edge : axis)(at),
          bend: hang(posture),
        }),
        elbow: "strain",
      };
    };
  }

  /*
   * The body with its supporting hand on that handle, unchanged for one hand.
   * Parameter body: The body.
   * Parameter tool: The held tool.
   * Returns: A reader of the posture with the supporting arm's goal, at the body
   * beneath the hands, the holding hand's grip frame and the support contact, or
   * null for one hand.
   */
  export function preparePosture(
    body: IAutoMovieMotionHumanBody,
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    support: IAutoMovieMotionHumanStrikingBlade.ISupport | null,
  ) => IAutoMovieMotionHumanPosture {
    const left: boolean = tool.side !== "left";
    const goal: ReturnType<typeof prepareGoal> = prepareGoal(body, tool);
    return (
      posture: IAutoMovieMotionHumanPosture,
      frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      support: IAutoMovieMotionHumanStrikingBlade.ISupport | null,
    ): IAutoMovieMotionHumanPosture => {
      if (support === null) return posture;
      const arm: IAutoMovieHumanLimbGoal = goal(posture, frame, support);
      return {
        ...posture,
        limbs: {
          ...posture.limbs,
          ...(left ? { leftArm: arm } : { rightArm: arm }),
        },
      };
    };
  }
}
