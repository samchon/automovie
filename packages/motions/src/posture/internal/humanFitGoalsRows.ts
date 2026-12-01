import { humanFitGoalsSlopes } from "./humanFitGoalsSlopes";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";
import type { IAutoMovieVector3, IAutoMovieMotionHumanFitGoals } from "@automovie/interface";
import { humanFitGoalsBounds } from "./humanFitGoalsBounds";
import { humanFitGoalsDirections } from "./humanFitGoalsDirections";
import { humanFitBalanceVelocities } from "./humanFitBalanceVelocities";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/*
 * Append the angle and centre equalities using the row owner's builder.
 * Parameter step: The whole-body step.
 * Parameter equal: The existing equality-row builder, receiving already scaled
 * slopes.
 * Parameter mm: The row owner's millimetres/milliradians scale.
 * Parameter readColumns: Optional lazy centre-velocity producer for this same
 * body, bones and ordered motions; called only after angle rows and when a
 * centre goal exists.
 */
export function humanFitGoalsRows(
  step: IHumanBodyFitRowsStep,
  equal: (
    key: string,
    f: (r: IHumanBodyFitRowsReading) => number,
    goal: number,
    coef: number[],
    weight: number,
    upper?: number,
  ) => void,
  mm: number,
  readColumns?: () => readonly IAutoMovieVector3[],
): void {
  step.angles.forEach(
    (target: IAutoMovieMotionHumanFitGoals.IAngle, k: number): void => {
      const [lo, hi]: readonly [number, number] = humanFitGoalsBounds(target);
      equal(
        `angle:${k}`,
        (r: IHumanBodyFitRowsReading): number => r.angles[k]!,
        lo,
        humanFitGoalsSlopes(step.at.bones, step.motions, target).map(
          (v: number, i: number): number => v * step.units[i]! * mm,
        ),
        target.price ?? step.price,
        hi,
      );
    },
  );
  if (step.centre === undefined) return;
  const target: IAutoMovieMotionHumanFitGoals.ICentre = step.centre;
  const columns: readonly IAutoMovieVector3[] =
    readColumns === undefined
      ? humanFitBalanceVelocities(step.body, step.at.bones, step.motions)
      : readColumns();
  humanFitGoalsDirections(target).forEach((axis: IAutoMovieVector3, k: number): void =>
    equal(
      `centre:${k}`,
      (r: IHumanBodyFitRowsReading): number =>
        AutoMovieEngineVector3.dot(r.centre!, axis),
      AutoMovieEngineVector3.dot(target.point, axis),
      columns.map(
        (v: IAutoMovieVector3, i: number): number =>
          AutoMovieEngineVector3.dot(v, axis) * step.units[i]! * mm,
      ),
      target.price ?? step.price,
    ),
  );
}
