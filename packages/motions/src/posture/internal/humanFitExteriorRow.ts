import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanJacobian, IAutoMovieMotionHumanQuadraticProgram, IAutoMoviePhysicalShapePairContact } from "@automovie/interface";
import { humanJacobianVelocity } from "./humanJacobianVelocity";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import type { IHumanFitExteriorPair } from "./IHumanFitExteriorPair";
import { humanFitExteriorGoal } from "./humanFitExteriorGoal";

/*
 * Keep an ordinary pair clear or aim at the midpoint of a selected contact's
 * numerical interval. The moving witness contributes minus its velocity
 * along the measured normal from body to the fixed obstacle.
 * Parameter step: The current geometric Jacobian and the step's units.
 * Parameter pair: The actual gap and witnesses already read at this iterate.
 * Parameter mm: Millimetres per metre, the quadratic program's row unit.
 * Returns: The linearized signed gap row in millimetres.
 */
export function humanFitExteriorRow(
  step: Pick<IHumanBodyFitRowsStep, ExteriorStep>,
  pair: IHumanFitExteriorPair,
  mm: number,
): IAutoMovieMotionHumanQuadraticProgram.IRow {
  const { distance, normal, pointA }: IAutoMoviePhysicalShapePairContact =
    pair.contact;
  const target: number = humanFitExteriorGoal(pair);
  const lower: number = (target === 0 ? -distance : target - distance) * mm;
  return {
    key: pair.key,
    index: step.index,
    coef: step.motions.map(
      (motion: IAutoMovieMotionHumanJacobian.IMotion, i: number): number =>
        -AutoMovieEngineVector3.dot(
          humanJacobianVelocity(motion, pair.bone, pointA),
          normal,
        ) *
        step.units[i]! *
        mm,
    ),
    l: lower,
    u: pair.held === true ? lower : Infinity,
    weight: step.price,
  };
}

/*
 * The parts of a fit step that write a row from a measured gap.
 */
type ExteriorStep = "motions" | "units" | "index" | "price";
