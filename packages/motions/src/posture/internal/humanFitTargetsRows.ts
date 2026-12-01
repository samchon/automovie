import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBodyFitTypes, IAutoMovieMotionHumanJacobian, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { humanJacobianTwist } from "./humanJacobianTwist";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import type { IHumanFitTargetsRead } from "./IHumanFitTargetsRead";
import type { IHumanFitTargetsStep } from "./IHumanFitTargetsStep";
import { humanFitTargetsTilt } from "./humanFitTargetsTilt";
import { humanFitTargetsAcross } from "./humanFitTargetsAcross";
import { humanFitTargetSlopesRotation } from "./humanFitTargetSlopesRotation";
import { humanFitTargetSlopesNormal } from "./humanFitTargetSlopesNormal";
import { humanFitTargetsTurn } from "./humanFitTargetsTurn";
import type { IHumanFitTargetsFrame } from "./IHumanFitTargetsFrame";
import { humanFitTargetsFrame } from "./humanFitTargetsFrame";
import { humanFitTargetsError } from "./humanFitTargetsError";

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
      const at: IHumanFitTargetsFrame = humanFitTargetsFrame(target, current, k);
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
              (r === current ? at : humanFitTargetsFrame(target, r, k)).point[axis],
            target.goal[axis],
            scaled(
              (motion: IAutoMovieMotionHumanJacobian.ITwist): number =>
                motion.linear[axis],
            ),
            price,
          );
      } else if (axes.length === 1) {
        const axis: RowsAxesItem = axes[0]!;
        const delta: number = humanFitTargetsError(target, at.point)[axis];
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
              : humanFitTargetsFrame(target, r, k).point[axis] - target.goal[axis],
        });
      } else {
        const delta: IAutoMovieVector3 = humanFitTargetsError(target, at.point);
        const distance: number = AutoMovieEngineVector3.length(delta);
        function f(r: IHumanFitTargetsReading): number {
          return r === current
            ? distance
            : AutoMovieEngineVector3.length(
                humanFitTargetsError(target, humanFitTargetsFrame(target, r, k).point),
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
                : -humanFitTargetsTurn(target.rotation!, humanFitTargetsFrame(target, r, k).turn)[axis],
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
                  : humanFitTargetsTilt(target, humanFitTargetsFrame(target, r, k).turn),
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

type RowsAxesItem = "x" | "y" | "z";

/*
 * Relative twists include the anchor's velocity at the effector point.
 */
function relative(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  r: IHumanFitTargetsReading,
  k: number,
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  at: IHumanFitTargetsFrame,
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
