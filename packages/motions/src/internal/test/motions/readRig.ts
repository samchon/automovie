import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import type { playMovementRig } from "./entity/playMovement";

/** What a played rig shows of itself at film seconds, for a test to compare. */
export namespace readRig {
  /** A played rig. */
  export type IPlan = ReturnType<typeof playMovementRig>;

  const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

  /** An effector's contact point, world metres. */
  export function effector(plan: IPlan, id: string, time: number): IAutoMovieVector3 {
    return frame(plan, "effector", id, time).position;
  }

  /** A link's world frame. */
  export function link(plan: IPlan, id: string, time: number): IAutoMovieRigidTransform {
    return frame(plan, "link", id, time);
  }

  /** How far an effector stands from its place at the plan's start, world metres. */
  export function moved(plan: IPlan, id: string, time: number): IAutoMovieVector3 {
    return AutoMovieGeometryVector3.subtract(effector(plan, id, time), effector(plan, id, plan.start));
  }

  /** Degrees the trunk's front stands above level. */
  export function pitch(plan: IPlan, time: number): number {
    return Math.asin(axis(plan, FORWARD, time).y) * 180 / Math.PI;
  }

  /** Degrees the trunk faces from +Z toward +X. */
  export function yaw(plan: IPlan, time: number): number {
    const forward: IAutoMovieVector3 = axis(plan, FORWARD, time);
    return Math.atan2(forward.x, forward.z) * 180 / Math.PI;
  }

  /** The height of the trunk's left axis: -1 lies on its left side, 1 on its right. */
  export function leftSide(plan: IPlan, time: number): number {
    return axis(plan, LEFT, time).y;
  }

  /** The world direction of a local axis of the trunk. */
  export function axis(plan: IPlan, local: IAutoMovieVector3, time: number): IAutoMovieVector3 {
    return AutoMovieGeometryQuaternion.rotateVector(plan.pose(time).root.rotation, local);
  }

  /** A link's own turn from its rest. */
  export function turn(plan: IPlan, id: string, time: number): IAutoMovieQuaternion {
    return plan.pose(time).links[id] ?? { x: 0, y: 0, z: 0, w: 1 };
  }

  /** Signed degrees of a link's turn about one of its own axes, for a turn about that axis alone. */
  export function degrees(plan: IPlan, id: string, about: "x" | "y" | "z", time: number): number {
    const rotation: IAutoMovieQuaternion = turn(plan, id, time);
    return 2 * Math.atan2(rotation[about], rotation.w) * 180 / Math.PI;
  }

  /** Degrees between two turns. */
  export function between(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
    const cosine: number = Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w);
    return 2 * Math.acos(Math.min(1, cosine)) * 180 / Math.PI;
  }

  /** Degrees between a link's forward axis and the way from it to a world point. */
  export function aside(plan: IPlan, id: string, point: IAutoMovieVector3, time: number): number {
    const { position } = link(plan, id, time);
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(point, position));
    return Math.acos(Math.min(1, AutoMovieGeometryVector3.dot(forward(plan, id, time), way))) * 180 / Math.PI;
  }

  /** The world direction of a link's forward axis. */
  export function forward(plan: IPlan, id: string, time: number): IAutoMovieVector3 {
    return AutoMovieGeometryQuaternion.rotateVector(link(plan, id, time).rotation, FORWARD);
  }

  /** Whether two numbers lie within a tolerance. */
  export function near(actual: number, expected: number, tolerance: number): boolean {
    return Math.abs(actual - expected) <= tolerance;
  }

  /** Whether two points lie within a tolerance, metres. */
  export function meets(actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance: number): boolean {
    return AutoMovieGeometryVector3.distance(actual, expected) <= tolerance;
  }

  /** Film seconds spread evenly from one to another, both included. */
  export function times(from: number, to: number, count: number): number[] {
    return Array.from({ length: count }, (_, i: number) => from + (to - from) * i / (count - 1));
  }

  function frame(plan: IPlan, type: "link" | "effector", id: string, time: number): IAutoMovieRigidTransform {
    const found = plan.frame(type, id, time);
    assert.ok(found, `no ${type} ${id}`);
    return found;
  }
}
