import { prepareHumanFitGoalsSlopes } from "./humanFitGoalsSlopes";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";
import type {
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFitGoalsBounds } from "./humanFitGoalsBounds";
import { humanFitGoalsDirections } from "./humanFitGoalsDirections";
import { prepareHumanFitBalanceVelocities } from "./humanFitBalanceVelocities";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/*
 * The angle and centre equalities, appended using the row owner's builder.
 * Parameter step: The whole-body step's body, units and goals.
 * Parameter moves: The bones each variable moves, in motion order.
 * Parameter mm: The row owner's millimetres/milliradians scale.
 * Returns: The appender of one step: the step, the existing equality-row
 * builder, receiving already scaled slopes, and an optional lazy
 * centre-velocity producer for this same body, bones and ordered motions,
 * called only after angle rows and when a centre goal exists.
 */
export function prepareHumanFitGoalsRows(
  step: Pick<IHumanBodyFitRowsStep, "body" | "units" | "angles" | "centre">,
  moves: readonly IAutoMovieMotionHumanJacobian.IMotion["moves"][],
  mm: number,
): (
  step: Pick<IHumanBodyFitRowsStep, "at" | "motions" | "price">,
  equal: Equal,
  readColumns?: () => readonly IAutoMovieVector3[],
) => void {
  const units: readonly number[] = step.units;
  const angles = step.angles.map(
    (target: IAutoMovieMotionHumanFitGoals.IAngle, k: number) => {
      const [lo, hi]: readonly [number, number] = humanFitGoalsBounds(target);
      return {
        key: `angle:${k}`,
        read: (r: IHumanBodyFitRowsReading): number => r.angles[k]!,
        lo,
        hi,
        slopes: prepareHumanFitGoalsSlopes(moves, target),
        price: target.price,
      };
    },
  );
  const target: IAutoMovieMotionHumanFitGoals.ICentre | undefined = step.centre;
  const centre =
    target === undefined
      ? undefined
      : {
          velocities: prepareHumanFitBalanceVelocities(step.body, moves),
          price: target.price,
          axes: humanFitGoalsDirections(target).map(
            (axis: IAutoMovieVector3, k: number) => ({
              axis,
              key: `centre:${k}`,
              read: (r: IHumanBodyFitRowsReading): number =>
                AutoMovieEngineVector3.dot(r.centre!, axis),
              goal: AutoMovieEngineVector3.dot(target.point, axis),
            }),
          ),
        };
  return (
    step: Pick<IHumanBodyFitRowsStep, "at" | "motions" | "price">,
    equal: Equal,
    readColumns?: () => readonly IAutoMovieVector3[],
  ): void => {
    for (const angle of angles)
      equal(
        angle.key,
        angle.read,
        angle.lo,
        angle
          .slopes(step.at.bones, step.motions)
          .map((v: number, i: number): number => v * units[i]! * mm),
        angle.price ?? step.price,
        angle.hi,
      );
    if (centre === undefined) return;
    const columns: readonly IAutoMovieVector3[] =
      readColumns === undefined
        ? centre.velocities(step.at.bones, step.motions)
        : readColumns();
    for (const { axis, key, read, goal } of centre.axes)
      equal(
        key,
        read,
        goal,
        columns.map(
          (v: IAutoMovieVector3, i: number): number =>
            AutoMovieEngineVector3.dot(v, axis) * units[i]! * mm,
        ),
        centre.price ?? step.price,
      );
  };
}

/*
 * The row owner's equality builder.
 */
type Equal = (
  key: string,
  f: (r: IHumanBodyFitRowsReading) => number,
  goal: number,
  coef: number[],
  weight: number,
  upper?: number,
) => void;
