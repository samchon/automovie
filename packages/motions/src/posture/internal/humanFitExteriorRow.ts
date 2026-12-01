import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanJacobian, IAutoMovieMotionHumanQuadraticProgram, IAutoMoviePhysicalShapePairContact } from "@automovie/interface";
import { prepareHumanJacobianVelocity } from "./humanJacobianVelocity";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import type { IHumanFitExteriorPair } from "./IHumanFitExteriorPair";
import { humanFitExteriorGoal } from "./humanFitExteriorGoal";

/*
 * Keep an ordinary pair clear or aim at the midpoint of a selected contact's
 * numerical interval. The moving witness contributes minus its velocity
 * along the measured normal from body to the fixed obstacle.
 * Parameter step: The step's units and variable domain.
 * Parameter moves: The bones each variable moves, in motion order.
 * Parameter bones: The bones whose colliders the pairs may carry.
 * Parameter mm: Millimetres per metre, the quadratic program's row unit.
 * Returns: The reader of the linearized signed gap row in millimetres, from the
 * current geometric Jacobian and the actual gap and witnesses already read at
 * this iterate.
 */
export function prepareHumanFitExteriorRow(
  step: Pick<IHumanBodyFitRowsStep, "units" | "index">,
  moves: readonly IAutoMovieMotionHumanJacobian.IMotion["moves"][],
  bones: readonly AutoMovieHumanoidBone[],
  mm: number,
): (
  step: Pick<IHumanBodyFitRowsStep, ExteriorStep>,
  pair: IHumanFitExteriorPair,
) => IAutoMovieMotionHumanQuadraticProgram.IRow {
  const units: readonly number[] = step.units;
  const index: readonly number[] = step.index;
  const velocities: ReturnType<typeof prepareHumanJacobianVelocity>[][] = [];
  for (const bone of bones)
    velocities[AutoMovieEngineBoneIndex[bone]] = moves.map((moved) =>
      prepareHumanJacobianVelocity(moved, bone),
    );
  return (
    step: Pick<IHumanBodyFitRowsStep, ExteriorStep>,
    pair: IHumanFitExteriorPair,
  ): IAutoMovieMotionHumanQuadraticProgram.IRow => {
    const { distance, normal, pointA }: IAutoMoviePhysicalShapePairContact =
      pair.contact;
    const target: number = humanFitExteriorGoal(pair);
    const lower: number = (target === 0 ? -distance : target - distance) * mm;
    const velocity: ReturnType<typeof prepareHumanJacobianVelocity>[] =
      velocities[AutoMovieEngineBoneIndex[pair.bone]]!;
    return {
      key: pair.key,
      index,
      coef: step.motions.map(
        (motion: IAutoMovieMotionHumanJacobian.IMotion, i: number): number =>
          -AutoMovieEngineVector3.dot(velocity[i]!(motion, pointA), normal) *
          units[i]! *
          mm,
      ),
      l: lower,
      u: pair.held === true ? lower : Infinity,
      weight: step.price,
    };
  };
}

/*
 * The parts of a fit step that write a row from a measured gap.
 */
type ExteriorStep = "motions" | "price";
