import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionPropHold,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { HumanHand } from "../../posture/internal/HumanHand";
import { StrikingHeldFrame } from "./StrikingHeldFrame";
import { StrikingHeldGoal } from "./StrikingHeldGoal";
import { humanHeldGrip } from "../../compose/internal/humanHeldGrip";
import { humanHeldHold } from "../../compose/internal/humanHeldHold";
import { prepareAlignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";

/*
 * A thing held in the hand as the effector of an action: a blade whose point
 * and edge are aimed, a firearm whose muzzle is aimed.
 *
 * A held prop is rigid in the hand from the instant the grip closed, so its
 * working point (a sword's point, a muzzle), its axis (the way the blade or the
 * barrel runs) and its edge (the way a blade cuts, a barrel's top) are
 * constants of the hand's frame for as long as it is held. This reads them once
 * at the action's entry, from where the prop is displayed and where the hand is
 * displayed, so the law aims the same thing the performance shows whichever way
 * the hand took the prop. With no prop named the hand itself is the effector:
 * the grip's centre, its line the hand's own from the wrist to the knuckles,
 * its edge the little finger's side, as a knife-hand cuts.
 *
 * The frame is the performance's own grip frame: the grip socket's point with
 * the hand bone's rotation. A goal built here puts the working point, not the
 * wrist, on its place: the goal's contact is the working point, so where the
 * wrist cannot turn the hand as asked the point stays and the turn gives way.
 */
export namespace StrikingHeld {
  /*
   * Read what a hand holds at an action's entry.
   * Parameter context: The action's context.
   * Parameter side: The holding hand.
   * Parameter prop: The held prop's subject id; absent for the bare hand.
   * Parameter points: The working point, optional working-line origin and edge;
   * a blade's `point` and `edge` when absent.
   * Returns: The tool in the hand's frame.
   * When a named affordance is absent, listing the ones it
   * has, or named working-line endpoints coincide.
   */
  export function of(
    context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
    side: AutoMovieHumanSide,
    prop?: string,
    points: IAutoMovieMotionHumanStrikingHeld.IPoints = {
      tip: "point",
      edge: "edge",
    },
  ): IAutoMovieMotionHumanStrikingHeld.ITool {
    if (prop === undefined) return bare(context.body, side);
    // The prop as the hand holds it, read by the one owner of that frame.
    return StrikingHeldFrame.read(motionHumanHeld(context, side, prop), points);
  }

  /*
   * The cancel table of an action whose effector is a held tool: anything may
   * follow from the named instant on, blended in by inertialization, the grip
   * kept so the tool stays in the hand.
   * Parameter instant: The event from which a follow-up may cut in.
   * Returns: The table.
   */
  export function follows(
    instant: string,
  ): IAutoMovieMotionHumanActionLaw["interrupts"] {
    return {
      any: [
        {
          window: { start: instant, end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: 0.15,
          keep: ["grip"],
        },
      ],
    };
  }

  /*
   * A bare hand as the tool: its grip socket, wrist-to-knuckle axis and
   * little-finger side, without reading an entry or a held prop.
   * Parameter body: The body whose grip socket supplies the hand's axes.
   * Parameter side: The hand.
   * Returns: The bare tool in the hand's grip frame.
   */
  export function bare(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanStrikingHeld.ITool {
    const grip: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
      body,
      side,
      "grip",
    )();
    const axis: IAutoMovieVector3 = { x: side === "left" ? 1 : -1, y: 0, z: 0 };
    return {
      side,
      tip: { x: 0, y: 0, z: 0 },
      axis,
      edge: StrikingHeldFrame.square(axis, AutoMovieEngineVector3.scale(grip.forward, -1)),
      rolls: false,
      length: 0,
      span: null,
    };
  }

  /*
   * Prepare the rigid hand rotation and kept-point offset for a fixed tool
   * orientation, then place hand frames at changing world points: the hand
   * frame that puts a point of the tool on a world point with the tool turned
   * as asked.
   * Parameter tool: The unchanged held tool's hand-local axis, edge and working
   * point.
   * Parameter back: The kept point's distance behind its working point, metres;
   * 0 places the working point itself.
   * Parameter axis: The unchanged nonzero world line; any non-zero vector.
   * Parameter edge: The unchanged world edge direction; only its part square to
   * the axis counts.
   * Returns: A reader of the hand's grip frame at a world point.
   */
  export function prepareHand(
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    back: number,
    axis: IAutoMovieVector3,
    edge: IAutoMovieVector3,
  ): (at: IAutoMovieVector3) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
    return prepareHandOffset(tool, back)(axis, edge);
  }

  /** Bind the tool-local offset before observing the world alignment. */
  export function prepareHandOffset(
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    back: number,
  ): (
    axis: IAutoMovieVector3,
    edge: IAutoMovieVector3,
  ) => (at: IAutoMovieVector3) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
    const local: IAutoMovieVector3 = StrikingHeldGoal.offset(tool, back);
    return (axis, edge) => {
      const rotation: IAutoMovieQuaternion = alignment(tool, axis, edge);
      const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        local,
      );
      return (at: IAutoMovieVector3): IAutoMovieMotionHumanStrikingHeld.IHandFrame => ({
        rotation: { ...rotation },
        point: AutoMovieEngineVector3.subtract(at, offset),
      });
    };
  }

  /*
   * A point of the tool in the world on a hand frame.
   * Parameter tool: The tool.
   * Parameter back: How far behind the working point along the axis, metres.
   * Returns: A reader of the point on the hand's grip frame, world metres.
   */
  export function preparePoint(
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    back: number = 0,
  ): (frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame) => IAutoMovieVector3 {
    const offset: IAutoMovieVector3 = StrikingHeldGoal.offset(tool, back);
    return (
      frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    ): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        frame.point,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, offset),
      );
  }

  /*
   * How far the tool on one hand frame lies from itself on another: the greater
   * of the displacements of the point it keeps and of its working point; a pose
   * that keeps the working point itself reads the line at the tool's own length
   * in place of the kept point, so a tool that keeps its point and points
   * elsewhere is counted.
   * Parameter tool: The tool.
   * Parameter back: The point the pose keeps, metres behind the working point.
   * Returns: A reader of the distance, metres, from the hand frame the arm
   * reaches and the hand frame asked.
   */
  export function prepareStrayed(
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    back: number,
  ): (
    fitted: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    asked: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  ) => number {
    const behind: ReturnType<typeof preparePoint> = preparePoint(
      tool,
      back > 0 ? back : tool.length,
    );
    const working: ReturnType<typeof preparePoint> = preparePoint(tool, 0);
    return (
      fitted: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      asked: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    ): number =>
      Math.max(
        AutoMovieEngineVector3.distance(behind(fitted), behind(asked)),
        AutoMovieEngineVector3.distance(working(fitted), working(asked)),
      );
  }

  /*
   * The grip window that keeps a held prop in its hand through an action; none
   * for the bare hand.
   * Parameter tool: The tool.
   * Returns: The contact windows.
   */
  export function grips(
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  ): IAutoMovieMotionHumanContactWindow[] {
    return tool.held === undefined ? [] : [humanHeldGrip(tool.held)];
  }

  /*
   * The hold a held prop is left in when the action ends, with the fingers the
   * hand had closed on it at the entry; none for the bare hand.
   * Parameter context: The action's context.
   * Parameter tool: The tool.
   * Returns: The holds for the plan.
   */
  export function holds(
    context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  ): IAutoMovieMotionPropHold[] {
    return tool.held === undefined
      ? []
      : [humanHeldHold(context, tool.held)];
  }

  /*
   * The same normalized rigid alignment for one-shot and fixed-orientation
   * placements.
   */
  function alignment(
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    axis: IAutoMovieVector3,
    edge: IAutoMovieVector3,
  ): IAutoMovieQuaternion {
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
    return prepareAlignHumanHandSurface({
      normal: tool.axis,
      forward: tool.edge,
    })({ normal: along, forward: StrikingHeldFrame.square(along, edge) });
  }

}

/*
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "body" | "entry" | "prop" | "subject";
