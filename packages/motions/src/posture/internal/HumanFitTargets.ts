import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanJacobianTwist } from "./HumanJacobian";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import type { IHumanFitTargetsRead } from "./IHumanFitTargetsRead";
import type { IHumanFitTargetsStep } from "./IHumanFitTargetsStep";
import { humanFitTargetsTilt } from "./humanFitTargetsTilt";
import { humanFitTargetsAcross } from "./humanFitTargetsAcross";
import { humanFitTargetSlopesRotation } from "./humanFitTargetSlopesRotation";
import { humanFitTargetSlopesNormal } from "./humanFitTargetSlopesNormal";

/*
 * Append point, point-bound, rotation and normal rows.
 * Parameter step: The current whole-body linearisation.
 * Parameter equal: The row owner's interval builder, in metres or radians.
 * Parameter mm: Its units multiplier.
 * Returns: The target rows.
 */
export function humanFitTargetsRows(
  step: IHumanFitTargetsStep,
  equal: (
    key: string,
    f: (r: IHumanFitTargetsReading) => number,
    goal: number,
    coef: number[],
    weight: number | undefined,
    upper?: number,
  ) => void,
  mm: number,
): IHumanFitTargetsRead[] {
  const rows: IHumanFitTargetsRead[] = [];
  const current: IHumanFitTargetsReading = step.at;
  step.targets.forEach(
    (target: IAutoMovieMotionHumanBodyFitTypes.ITarget, k: number): void => {
      const at: IFrame = frame(target, current, k);
      const motions: IAutoMovieMotionHumanJacobian.ITwist[] =
        step.motions.map(
          (
            motion: IAutoMovieMotionHumanJacobian.IMotion,
          ): IAutoMovieMotionHumanJacobian.ITwist =>
            relative(target, current, k, motion, at),
        );
      const axes: readonly RowsAxesItem[] = target.axes ?? ["x", "y", "z"];
      function scaled(
        f: (
          motion: IAutoMovieMotionHumanJacobian.ITwist,
          i: number,
        ) => number,
      ): number[] {
        return motions.map(
          (motion: IAutoMovieMotionHumanJacobian.ITwist, i: number): number =>
            f(motion, i) * step.units[i]! * mm,
        );
      }
      const price: number | undefined =
        target.required === true ? undefined : (target.price ?? step.price);
      if (target.bound === undefined) {
        for (const axis of axes)
          equal(
            `${axis}:${k}`,
            (r: IHumanFitTargetsReading): number =>
              (r === current ? at : frame(target, r, k)).point[axis],
            target.goal[axis],
            scaled(
              (motion: IAutoMovieMotionHumanJacobian.ITwist): number =>
                motion.linear[axis],
            ),
            price,
          );
      } else if (axes.length === 1) {
        const axis: RowsAxesItem = axes[0]!;
        const delta: number = error(target, at.point)[axis];
        rows.push({
          row: {
            key: `point-interval:${k}`,
            index: step.index,
            coef: scaled(
              (motion: IAutoMovieMotionHumanJacobian.ITwist): number =>
                motion.linear[axis],
            ),
            l: (-target.bound - delta) * mm,
            u: (target.bound - delta) * mm,
            weight: price,
          },
          f: (r: IHumanFitTargetsReading): number =>
            r === current
              ? delta
              : frame(target, r, k).point[axis] - target.goal[axis],
        });
      } else {
        const delta: IAutoMovieVector3 = error(target, at.point);
        const distance: number = AutoMovieEngineVector3.length(delta);
        function f(r: IHumanFitTargetsReading): number {
          return r === current
            ? distance
            : AutoMovieEngineVector3.length(
                error(target, frame(target, r, k).point),
              );
        }
        rows.push({
          row: {
            key: `point-ball:${k}`,
            index: step.index,
            coef: scaled(
              (motion: IAutoMovieMotionHumanJacobian.ITwist): number =>
                distance === 0
                  ? 0
                  : AutoMovieEngineVector3.dot(delta, motion.linear) /
                    distance,
            ),
            l: -Infinity,
            u: (target.bound - distance) * mm,
            weight: price,
          },
          f,
        });
      }
      if (target.rotation !== undefined) {
        const e: IAutoMovieVector3 = humanFitTargetsTurn(target.rotation, at.turn);
        const columns: IAutoMovieVector3[] = humanFitTargetSlopesRotation(
          e,
          motions,
        );
        for (const axis of ["x", "y", "z"] as const)
          equal(
            `r${axis}:${k}`,
            (r: IHumanFitTargetsReading): number =>
              r === current
                ? -e[axis]
                : -humanFitTargetsTurn(target.rotation!, frame(target, r, k).turn)[axis],
            0,
            scaled(
              (
                _motion: IAutoMovieMotionHumanJacobian.ITwist,
                i: number,
              ): number => columns[i]![axis],
            ),
            price,
          );
      }
      if (target.normal !== undefined) {
        const axes: [IAutoMovieVector3, IAutoMovieVector3] = humanFitTargetsAcross(
          target.normal.world,
        );
        const columns: IAutoMovieVector3[] = humanFitTargetSlopesNormal(
          target.normal,
          at.turn,
          motions,
        );
        let normalAt: IAutoMovieVector3 | undefined;
        axes.forEach((axis: IAutoMovieVector3, j: number): void =>
          equal(
            `n${j}:${k}`,
            (r: IHumanFitTargetsReading): number =>
              AutoMovieEngineVector3.dot(
                r === current
                  ? (normalAt ??= humanFitTargetsTilt(target, at.turn))
                  : humanFitTargetsTilt(target, frame(target, r, k).turn),
                axis,
              ),
            0,
            scaled(
              (
                _motion: IAutoMovieMotionHumanJacobian.ITwist,
                i: number,
              ): number => AutoMovieEngineVector3.dot(columns[i]!, axis),
            ),
            price,
          ),
        );
      }
    },
  );
  return rows;
}

/*
 * Signed exact-point errors or excess outside the point bound, then turns.
 * Parameter target: The goal and physical radius, if any.
 * Parameter r: The current body reading.
 * Parameter k: Its target index.
 * Returns: Metres and radians in row order.
 */
export function humanFitTargetsMisses(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  r: IHumanFitTargetsReading,
  k: number,
): number[] {
  const at: IFrame = frame(target, r, k);
  const delta: IAutoMovieVector3 = error(target, at.point);
  const out: number[] =
    target.bound === undefined
      ? (target.axes ?? (["x", "y", "z"] as const)).map(
          (axis: MissesOutAxis): number => delta[axis],
        )
      : [Math.max(0, AutoMovieEngineVector3.length(delta) - target.bound)];
  if (target.rotation !== undefined) {
    const e: IAutoMovieVector3 = humanFitTargetsTurn(target.rotation, at.turn);
    out.push(e.x, e.y, e.z);
  }
  if (target.normal !== undefined) {
    const e: IAutoMovieVector3 = humanFitTargetsTilt(target, at.turn);
    for (const axis of humanFitTargetsAcross(target.normal.world))
      out.push(AutoMovieEngineVector3.dot(e, axis));
  }
  return out;
}

/*
 * Actual distance to the target centre and orientation error.
 * Parameter target: The goal.
 * Parameter r: The current body reading.
 * Parameter k: Its index.
 * Returns: Point distance in millimetres, without subtracting its physical
 * radius, and turn in degrees.
 */
export function humanFitTargetsResidual(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  r: IHumanFitTargetsReading,
  k: number,
): IResidualResult {
  const at: IFrame = frame(target, r, k);
  return {
    point: AutoMovieEngineVector3.length(error(target, at.point)) * 1000,
    turn:
      (AutoMovieEngineVector3.length(
        target.rotation !== undefined
          ? humanFitTargetsTurn(target.rotation, at.turn)
          : target.normal !== undefined
            ? humanFitTargetsTilt(target, at.turn)
            : ZERO,
      ) *
        180) /
      Math.PI,
  };
}

/*
 * Rotation vector taking current to goal, in the shared frame's radians.
 */
export function humanFitTargetsTurn(
  goal: IAutoMovieQuaternion,
  current: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    goal,
    AutoMovieEngineQuaternion.inverse(current),
  );
  const sign: number = q.w < 0 ? -1 : 1;
  const v: IAutoMovieVector3 = {
    x: q.x * sign,
    y: q.y * sign,
    z: q.z * sign,
  };
  const sine: number = AutoMovieEngineVector3.length(v);
  return sine < 1e-12
    ? { ...ZERO }
    : AutoMovieEngineVector3.scale(
        v,
        (2 * Math.atan2(sine, Math.abs(q.w))) / sine,
      );
}

type IResidualResult = { point: number; turn: number };

type MissesOutAxis = "x" | "y" | "z";

type RowsAxesItem = "x" | "y" | "z";
interface IFrameAnchor {
  /*
   * The bone whose velocity carries the frame, when it moves.
   */
  bone: AutoMovieHumanoidBone | undefined;

  /*
   * Rotation from the world into the goal frame.
   */
  inverse: IAutoMovieQuaternion;
}

/*
 * An effector expressed in its goal's reference frame.
 */
interface IFrame {
  point: IAutoMovieVector3;
  turn: IAutoMovieQuaternion;

  /*
   * Present for a fixed or moving goal frame. Its inverse also transforms this
   * model's relative twists.
   */
  anchor?: IFrameAnchor;
}

/*
 * The additive identity for world or goal-frame velocities.
 */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * Read each new goal frame on its actual anchor, sharing that same inverse with
 * the current model's relative twists.
 */
function frame(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  r: IHumanFitTargetsReading,
  k: number,
): IFrame {
  if (target.on === undefined)
    return target.frame === undefined
      ? { point: r.points[k]!, turn: r.turns[k]! }
      : expressed(r, k, target.frame.position, target.frame.rotation);
  const anchor: IAutoMovieResolvedBone | undefined = r.bones.get(target.on);
  if (anchor === undefined)
    throw new Error(`Target anchor ${target.on} is absent`);
  return expressed(r, k, anchor.worldPosition, anchor.worldRotation, target.on);
}

/*
 * Express the effector and its turn in the supplied goal frame.
 */
function expressed(
  r: IHumanFitTargetsReading,
  k: number,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  bone?: AutoMovieHumanoidBone,
): IFrame {
  const inverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(rotation);
  return {
    point: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(r.points[k]!, position),
    ),
    turn: AutoMovieEngineQuaternion.multiply(inverse, r.turns[k]!),
    anchor: { bone, inverse },
  };
}

/*
 * Relative twists include the anchor's velocity at the effector point.
 */
function relative(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  r: IHumanFitTargetsReading,
  k: number,
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  at: IFrame,
): IAutoMovieMotionHumanJacobian.ITwist {
  const own: IAutoMovieMotionHumanJacobian.ITwist = humanJacobianTwist(
    motion,
    target.bone,
    r.points[k]!,
  );
  if (at.anchor === undefined) return own;
  const bone: AutoMovieHumanoidBone | undefined = at.anchor.bone;
  const on: IAutoMovieMotionHumanJacobian.ITwist | undefined =
    bone === undefined
      ? undefined
      : target.bone === bone
        ? own
        : humanJacobianTwist(motion, bone, r.points[k]!);
  const inverse: IAutoMovieQuaternion = at.anchor.inverse;
  return {
    linear: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      on === undefined
        ? own.linear
        : AutoMovieEngineVector3.subtract(own.linear, on.linear),
    ),
    angular: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      on === undefined
        ? own.angular
        : AutoMovieEngineVector3.subtract(own.angular, on.angular),
    ),
  };
}
type ErrorAxesItem = "x" | "y" | "z";

/*
 * Point error projected on the declared axes; a bound is a metric radius.
 */
function error(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  if (target.bound !== undefined && target.bound < 0)
    throw new Error("A point bound must be nonnegative metres");
  const axes: readonly ErrorAxesItem[] = target.axes ?? ["x", "y", "z"];
  return {
    x: axes.includes("x") ? point.x - target.goal.x : 0,
    y: axes.includes("y") ? point.y - target.goal.y : 0,
    z: axes.includes("z") ? point.z - target.goal.z : 0,
  };
}
