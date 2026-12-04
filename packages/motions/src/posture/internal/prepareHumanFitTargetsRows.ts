import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFitTargetsFrame } from "./IHumanFitTargetsFrame";
import type { IHumanFitTargetsRead } from "./IHumanFitTargetsRead";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import type { IHumanFitTargetsStep } from "./IHumanFitTargetsStep";
import { humanFitTargetSlopesRotation } from "./humanFitTargetSlopesRotation";
import { humanFitTargetsAcross } from "./humanFitTargetsAcross";
import { prepareHumanFitTargetSlopesNormal } from "./prepareHumanFitTargetSlopesNormal";
import { prepareHumanFitTargetsError } from "./prepareHumanFitTargetsError";
import { prepareHumanFitTargetsFrame } from "./prepareHumanFitTargetsFrame";
import { prepareHumanFitTargetsTilt } from "./prepareHumanFitTargetsTilt";
import { prepareHumanFitTargetsTurn } from "./prepareHumanFitTargetsTurn";
import { prepareHumanJacobianTwist } from "../../internal/arm-trajectory/kinematics/prepareHumanJacobianTwist";

/*
 * The point, point-bound, rotation and normal rows.
 * Parameter step: The step's units, variable domain and goals.
 * Parameter moves: The bones each variable moves, in motion order.
 * Parameter mm: The row owner's units multiplier.
 * Returns: The appender of one step's target rows, from the current whole-body
 * linearisation and the row owner's interval builder, in metres or radians.
 */
export function prepareHumanFitTargetsRows(
  step: Pick<IHumanFitTargetsStep, "units" | "index" | "targets">,
  moves: readonly IAutoMovieMotionHumanJacobian.IMotion["moves"][],
  mm: number,
): (
  step: Pick<IHumanFitTargetsStep, LiveStep>,
  equal: Equal,
) => IHumanFitTargetsRead[] {
  const units: readonly number[] = step.units;
  const targets: TargetRows[] = step.targets.map((target, k) =>
    prepareTarget(step.index, moves, target, k, scaled, mm),
  );
  function scaled(
    motions: readonly IAutoMovieMotionHumanJacobian.ITwist[],
    f: (motion: IAutoMovieMotionHumanJacobian.ITwist, i: number) => number,
  ): number[] {
    return motions.map(
      (motion: IAutoMovieMotionHumanJacobian.ITwist, i: number): number =>
        f(motion, i) * units[i]! * mm,
    );
  }
  return (
    step: Pick<IHumanFitTargetsStep, LiveStep>,
    equal: Equal,
  ): IHumanFitTargetsRead[] =>
    targets.flatMap((rows) => rows(step, equal));
}

/*
 * One target's rows.
 */
function prepareTarget(
  index: readonly number[],
  moves: readonly IAutoMovieMotionHumanJacobian.IMotion["moves"][],
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  k: number,
  scaled: Scaled,
  mm: number,
): TargetRows {
  const frame = prepareHumanFitTargetsFrame(target, k);
  const relative = moves.map((moved) => prepareRelative(target, k, moved));
  const axes: readonly RowsAxesItem[] = target.axes ?? ["x", "y", "z"];
  const point: PointRows =
    target.bound === undefined
      ? preparePoint(target, axes, k, frame, scaled)
      : axes.length === 1
        ? prepareInterval(
            index,
            target,
            target.bound,
            axes[0]!,
            k,
            frame,
            scaled,
            mm,
          )
        : prepareBall(index, target, target.bound, k, frame, scaled, mm);
  const rotation =
    target.rotation === undefined
      ? undefined
      : prepareRotation(target.rotation, k, frame, scaled);
  const normal =
    target.normal === undefined
      ? undefined
      : prepareNormal(target, target.normal, k, frame, scaled);
  return (step, equal): IHumanFitTargetsRead[] => {
    const current: IHumanFitTargetsReading = step.at;
    const at: IHumanFitTargetsFrame = frame(current);
    const motions: IAutoMovieMotionHumanJacobian.ITwist[] = step.motions.map(
      (
        motion: IAutoMovieMotionHumanJacobian.IMotion,
        i: number,
      ): IAutoMovieMotionHumanJacobian.ITwist =>
        relative[i]!(current, motion, at),
    );
    const moment: IMoment = {
      current,
      at,
      motions,
      price:
        target.required === true ? undefined : (target.price ?? step.price),
    };
    const rows: IHumanFitTargetsRead[] = point(moment, equal);
    rotation?.(moment, equal);
    normal?.(moment, equal);
    return rows;
  };
}

/*
 * A point's equality on each of its axes.
 */
function preparePoint(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  axes: readonly RowsAxesItem[],
  k: number,
  frame: Frame,
  scaled: Scaled,
): PointRows {
  const rows = axes.map((axis: RowsAxesItem) => ({
    axis,
    key: `${axis}:${k}`,
    goal: target.goal[axis],
  }));
  return ({ current, at, motions, price }, equal) => {
    for (const { axis, key, goal } of rows)
      equal(
        key,
        (r: IHumanFitTargetsReading): number =>
          (r === current ? at : frame(r)).point[axis],
        goal,
        scaled(
          motions,
          (motion: IAutoMovieMotionHumanJacobian.ITwist): number =>
            motion.linear[axis],
        ),
        price,
      );
    return [];
  };
}

/*
 * A point's interval on its one axis.
 */
function prepareInterval(
  index: readonly number[],
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  bound: number,
  axis: RowsAxesItem,
  k: number,
  frame: Frame,
  scaled: Scaled,
  mm: number,
): PointRows {
  const error = prepareHumanFitTargetsError(target);
  const key: string = `point-interval:${k}`;
  const goal: number = target.goal[axis];
  return ({ current, at, motions, price }) => {
    const delta: number = error(at.point)[axis];
    return [
      {
        row: {
          key,
          index,
          coef: scaled(
            motions,
            (motion: IAutoMovieMotionHumanJacobian.ITwist): number =>
              motion.linear[axis],
          ),
          l: (-bound - delta) * mm,
          u: (bound - delta) * mm,
          weight: price,
        },
        f: (r: IHumanFitTargetsReading): number =>
          r === current ? delta : frame(r).point[axis] - goal,
      },
    ];
  };
}

/*
 * A point's bounded distance.
 */
function prepareBall(
  index: readonly number[],
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  bound: number,
  k: number,
  frame: Frame,
  scaled: Scaled,
  mm: number,
): PointRows {
  const error = prepareHumanFitTargetsError(target);
  const key: string = `point-ball:${k}`;
  return ({ current, at, motions, price }) => {
    const delta: IAutoMovieVector3 = error(at.point);
    const distance: number = AutoMovieEngineVector3.length(delta);
    return [
      {
        row: {
          key,
          index,
          coef: scaled(
            motions,
            (motion: IAutoMovieMotionHumanJacobian.ITwist): number =>
              distance === 0
                ? 0
                : AutoMovieEngineVector3.dot(delta, motion.linear) / distance,
          ),
          l: -Infinity,
          u: (bound - distance) * mm,
          weight: price,
        },
        f: (r: IHumanFitTargetsReading): number =>
          r === current
            ? distance
            : AutoMovieEngineVector3.length(error(frame(r).point)),
      },
    ];
  };
}

/*
 * A rotation's three equalities.
 */
function prepareRotation(
  goal: IAutoMovieQuaternion,
  k: number,
  frame: Frame,
  scaled: Scaled,
): TurnRows {
  const turn = prepareHumanFitTargetsTurn(goal);
  const rows = (["x", "y", "z"] as const).map((axis) => ({
    axis,
    key: `r${axis}:${k}`,
  }));
  return ({ current, at, motions, price }, equal) => {
    const e: IAutoMovieVector3 = turn(at.turn);
    const columns: IAutoMovieVector3[] = humanFitTargetSlopesRotation(
      e,
      motions,
    );
    for (const { axis, key } of rows)
      equal(
        key,
        (r: IHumanFitTargetsReading): number =>
          r === current ? -e[axis] : -turn(frame(r).turn)[axis],
        0,
        scaled(
          motions,
          (_motion: IAutoMovieMotionHumanJacobian.ITwist, i: number): number =>
            columns[i]![axis],
        ),
        price,
      );
  };
}

/*
 * A normal's two equalities across its goal.
 */
function prepareNormal(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  normal: NonNullable<IAutoMovieMotionHumanBodyFitTypes.ITarget["normal"]>,
  k: number,
  frame: Frame,
  scaled: Scaled,
): TurnRows {
  const tilt = prepareHumanFitTargetsTilt(target);
  const slopes = prepareHumanFitTargetSlopesNormal(normal);
  const rows = humanFitTargetsAcross(normal.world).map((axis, j) => ({
    axis,
    key: `n${j}:${k}`,
  }));
  return ({ current, at, motions, price }, equal) => {
    const columns: IAutoMovieVector3[] = slopes(at.turn, motions);
    const normalAt: IAutoMovieVector3 = tilt(at.turn);
    for (const { axis, key } of rows)
      equal(
        key,
        (r: IHumanFitTargetsReading): number =>
          AutoMovieEngineVector3.dot(
            r === current ? normalAt : tilt(frame(r).turn),
            axis,
          ),
        0,
        scaled(
          motions,
          (_motion: IAutoMovieMotionHumanJacobian.ITwist, i: number): number =>
            AutoMovieEngineVector3.dot(columns[i]!, axis),
        ),
        price,
      );
  };
}

/*
 * Relative twists include the anchor's velocity at the effector point.
 */
function prepareRelative(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  k: number,
  moves: IAutoMovieMotionHumanJacobian.IMotion["moves"],
): (
  r: IHumanFitTargetsReading,
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  at: IHumanFitTargetsFrame,
) => IAutoMovieMotionHumanJacobian.ITwist {
  const owned = prepareHumanJacobianTwist(moves, target.bone);
  const same: boolean = target.on === target.bone;
  const anchored =
    target.on === undefined || same
      ? undefined
      : prepareHumanJacobianTwist(moves, target.on);
  return (
    r: IHumanFitTargetsReading,
    motion: IAutoMovieMotionHumanJacobian.IMotion,
    at: IHumanFitTargetsFrame,
  ): IAutoMovieMotionHumanJacobian.ITwist => {
    const own: IAutoMovieMotionHumanJacobian.ITwist = owned(
      motion,
      r.points[k]!,
    );
    if (at.anchor === undefined) return own;
    const on: IAutoMovieMotionHumanJacobian.ITwist | undefined = same
      ? own
      : anchored?.(motion, r.points[k]!);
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
  };
}

type RowsAxesItem = "x" | "y" | "z";

type LiveStep = "at" | "motions" | "price";

type Frame = (r: IHumanFitTargetsReading) => IHumanFitTargetsFrame;

/*
 * The row owner's interval builder.
 */
type Equal = (
  key: string,
  f: (r: IHumanFitTargetsReading) => number,
  goal: number,
  coef: number[],
  weight: number | undefined,
  upper?: number,
) => void;

/*
 * A slope per twist, in the solved units.
 */
type Scaled = (
  motions: readonly IAutoMovieMotionHumanJacobian.ITwist[],
  f: (motion: IAutoMovieMotionHumanJacobian.ITwist, i: number) => number,
) => number[];

/*
 * One target at the reading the step starts from.
 */
interface IMoment {
  current: IHumanFitTargetsReading;
  at: IHumanFitTargetsFrame;
  motions: readonly IAutoMovieMotionHumanJacobian.ITwist[];
  price: number | undefined;
}

type TargetRows = (
  step: Pick<IHumanFitTargetsStep, LiveStep>,
  equal: Equal,
) => IHumanFitTargetsRead[];

type PointRows = (moment: IMoment, equal: Equal) => IHumanFitTargetsRead[];

type TurnRows = (moment: IMoment, equal: Equal) => void;
