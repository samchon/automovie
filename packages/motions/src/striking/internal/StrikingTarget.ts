import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingTarget,
  IAutoMovieMotionTarget,
  IAutoMovieMotionTargetShadow,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";

/*
 * The relations every striking law reads from its entry state and its target:
 * which side leads, the line to the target, the feet as placed, and how a foot
 * steps along the line or pivots on its ball.
 */
export namespace StrikingTarget {
  /*
   * Where an unaimed strike goes: at the line's height (low below the hips by
   * 0.3 thighs, high half a head-radius under the head's top, the chest
   * otherwise) and the range given, or the range read for that height, along
   * the stance's forward from the stance's centre.
   * Parameter m: The striker's heights and lengths.
   * Parameter target: The unaimed target's line and range.
   * Parameter from: The stance's centre and forward.
   * Parameter range: The range for a height, metres.
   * Returns: The point, world metres.
   */
  export function unaimed(
    m: Pick<
      IAutoMovieMotionHumanBody["measure"],
      "hipHeight" | "thigh" | "headHeight" | "headRadius" | "chestHeight"
    >,
    target: IAutoMovieMotionTargetShadow,
    from: IAutoMovieMotionHumanStrikingTarget.IStance,
    range: (height: number) => number,
  ): IAutoMovieVector3 {
    const height: number =
      target.line === "low"
        ? m.hipHeight - 0.3 * m.thigh
        : target.line === "high"
          ? m.headHeight - 0.5 * m.headRadius
          : m.chestHeight;
    const distance: number = target.range ?? range(height);
    return {
      x: from.centre.x + from.forward.x * distance,
      y: height,
      z: from.centre.z + from.forward.z * distance,
    };
  }

  /*
   * How long before its start an action reads another performer to plan,
   * seconds: one film frame. Perception precedes action, and the rule keeps
   * every plan-time read in the other's earlier actions, so two performers
   * starting at the same instant (simultaneous strikes, a guard facing a guard)
   * never wait on each other's plans.
   */
  export const LOOK: number = 1 / 24;

  /*
   * The leading side of an entry: the foot farther ahead along the body's
   * heading, orthodox (`left`) when the feet are level.
   * Parameter entry: The entry state.
   * Returns: The leading side.
   */
  export function lead(entry: ILeadEntry): AutoMovieHumanSide {
    const r: number = (entry.posture.yaw * Math.PI) / 180;
    const forward: IAutoMovieVector3 = { x: Math.sin(r), y: 0, z: Math.cos(r) };
    const ahead: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(
        entry.feet.right.ankle,
        entry.feet.left.ankle,
      ),
      forward,
    );
    return ahead > 0.02 ? "right" : "left";
  }

  /*
   * The horizontal unit line from a root to a target, or the heading's forward
   * when the target stands over the root.
   * Parameter root: The root, world metres.
   * Parameter target: The target point, world metres.
   * Parameter yaw: The fallback heading, degrees.
   * Returns: A horizontal unit vector.
   */
  export function line(
    root: IAutoMovieVector3,
    target: IAutoMovieVector3,
    yaw: number,
  ): IAutoMovieVector3 {
    const d: IAutoMovieVector3 = {
      x: target.x - root.x,
      y: 0,
      z: target.z - root.z,
    };
    if (AutoMovieEngineVector3.length(d) > 1e-6)
      return AutoMovieEngineVector3.normalize(d);
    const r: number = (yaw * Math.PI) / 180;
    return { x: Math.sin(r), y: 0, z: Math.cos(r) };
  }

  /*
   * The line's heading.
   * Parameter line: A horizontal unit vector.
   * Returns: Degrees about +Y.
   */
  export function heading(line: IAutoMovieVector3): number {
    return (Math.atan2(line.x, line.z) * 180) / Math.PI;
  }

  /*
   * The entry's feet as placements.
   * Parameter entry: The entry state.
   * Returns: Each foot's ankle and rotation.
   */
  export function feet(
    entry: IFeetEntry,
  ): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
    return {
      left: {
        ankle: entry.feet.left.ankle,
        rotation: entry.feet.left.rotation,
      },
      right: {
        ankle: entry.feet.right.ankle,
        rotation: entry.feet.right.rotation,
      },
    };
  }

  /*
   * A foot moved along a line and lifted.
   * Parameter foot: The foot.
   * Parameter line: The horizontal unit line.
   * Parameter distance: How far along it, metres.
   * Parameter lift: How high above its place, metres.
   * Returns: The moved foot.
   */
  export function slide(
    foot: IAutoMovieMotionHumanFoot.IPlacement,
    line: IAutoMovieVector3,
    distance: number,
    lift: number,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    return {
      ankle: AutoMovieEngineVector3.add(foot.ankle, {
        x: line.x * distance,
        y: lift,
        z: line.z * distance,
      }),
      rotation: foot.rotation,
    };
  }

  /*
   * A foot turned about its ball, which stays fixed on the floor, with its heel
   * raised: the forefoot pivot of a rear-hand punch or a kick's support foot.
   * Parameter body: The body.
   * Parameter side: The foot.
   * Returns: For the foot's current placement, including any inherited heel
   * tilt, the turn about the ball, degrees about +Y, and the heel raise,
   * degrees (the foot's pitch, toes down), the pivoted foot.
   */
  export function preparePivot(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
    turn: number,
    raise: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement {
    const local: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      side,
      "ball",
    )();
    return (
      foot: IAutoMovieMotionHumanFoot.IPlacement,
      turn: number,
      raise: number,
    ): IAutoMovieMotionHumanFoot.IPlacement => {
      if (turn === 0 && raise === 0) return { ...foot };
      const ball: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        foot.ankle,
        AutoMovieEngineQuaternion.rotateVector(foot.rotation, local),
      );
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        HumanFootRotation(turn, 0),
        AutoMovieEngineQuaternion.multiply(
          foot.rotation,
          HumanFootRotation(0, -raise),
        ),
      );
      return {
        ankle: AutoMovieEngineVector3.subtract(
          ball,
          AutoMovieEngineQuaternion.rotateVector(rotation, local),
        ),
        rotation,
      };
    };
  }

  /*
   * A strike's aim at a film second: the context's aim for a person, a prop or
   * a point; for no target, a virtual opponent's point built from the
   * performer's own measure on the stance's line (the heading turned back by
   * the stance turn when the feet are staggered), at the line's height (low:
   * the thigh's upper third, middle: the chest, high: the head less half its
   * radius) and at the technique's range unless the target names one.
   * Parameter context: The action's context.
   * Parameter target: The target.
   * Parameter range: The technique's range from the stance centre, metres, given
   * the line height.
   * Returns: For film seconds, the world point.
   */
  export function prepareAim(
    context: IAutoMovieMotionHumanActionContext,
    target: IAutoMovieMotionTarget,
    range: (height: number) => number,
  ): (t: number) => IAutoMovieVector3 {
    if (target.kind !== "none") {
      const aim: ReturnType<typeof context.prepareAim> =
        context.prepareAim(target);
      return (t: number): IAutoMovieVector3 => aim(t).point;
    }
    const virtual: IAutoMovieVector3 = unaimed(
      context.body.measure,
      target,
      stance(context.entry),
      range,
    );
    return (): IAutoMovieVector3 => virtual;
  }

  /*
   * The line a virtual opponent stands on: from midway between the entry's
   * ankles, along the heading turned back by the stance turn when the feet are
   * staggered (a 5 cm stagger decides).
   * Parameter entry: The action's entry.
   * Returns: The stance centre and the unit direction toward the opponent.
   */
  export function stance(
    entry: IStanceEntry,
  ): IAutoMovieMotionHumanStrikingTarget.IStance {
    const r0: number = (entry.posture.yaw * Math.PI) / 180;
    const staggered: boolean =
      Math.abs(
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(
            entry.feet.left.ankle,
            entry.feet.right.ankle,
          ),
          { x: Math.sin(r0), y: 0, z: Math.cos(r0) },
        ),
      ) > 0.05;
    const yaw: number =
      entry.posture.yaw +
      (staggered ? (StrikingTarget.lead(entry) === "left" ? 30 : -30) : 0);
    const r: number = (yaw * Math.PI) / 180;
    return {
      centre: {
        x: (entry.feet.left.ankle.x + entry.feet.right.ankle.x) / 2,
        y: 0,
        z: (entry.feet.left.ankle.z + entry.feet.right.ankle.z) / 2,
      },
      forward: { x: Math.sin(r), y: 0, z: Math.cos(r) },
    };
  }

  /** The `entry` argument of `lead`. */
  export interface ILeadEntry {
    posture: Pick<IAutoMovieMotionHumanPosture, "yaw">;
    feet: Record<
      AutoMovieHumanSide,
      Pick<IAutoMovieMotionHumanEntryState.IFoot, "ankle" | "rotation">
    >;
  }

  /** The `entry` argument of `feet`. */
  export interface IFeetEntry {
    posture: Pick<IAutoMovieMotionHumanPosture, "yaw">;
    feet: Record<
      AutoMovieHumanSide,
      Pick<IAutoMovieMotionHumanEntryState.IFoot, "ankle" | "rotation">
    >;
  }

  /** The `entry` argument of `stance`. */
  export interface IStanceEntry {
    posture: Pick<IAutoMovieMotionHumanPosture, "yaw">;
    feet: Record<
      AutoMovieHumanSide,
      Pick<IAutoMovieMotionHumanEntryState.IFoot, "ankle" | "rotation">
    >;
  }
}
