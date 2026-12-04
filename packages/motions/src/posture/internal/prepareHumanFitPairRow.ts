import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanJacobian,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBodyFitRowsRead } from "../../internal/body-fit/IHumanBodyFitRowsRead";
import type { IHumanBodyFitRowsReading } from "../../internal/body-fit/IHumanBodyFitRowsReading";
import type { IHumanBodyFitRowsStep } from "../../internal/body-fit/IHumanBodyFitRowsStep";
import type { IHumanFitPairsGap } from "./IHumanFitPairsGap";
import type { IHumanFitPairsPair } from "./IHumanFitPairsPair";
import { prepareHumanFitPairGap } from "./prepareHumanFitPairGap";
import { prepareHumanJacobianVelocity } from "./prepareHumanJacobianVelocity";

/*
 * A pair's row of one step: its gap kept at or above minus `band`, in
 * millimetres per solved unit, linearised by the closest points' velocities
 * along the line from the second to the first.
 * Parameter step: The step's units and variable domain.
 * Parameter moves: The bones each variable moves, in motion order.
 * Parameter pair: The pair.
 * Parameter band: How far the gap may fall below nought unpriced, metres.
 * Parameter mm: Millimetres in a metre, the rows' unit.
 * Returns: The reader of the row and the reading it linearises, from the step's
 * motions and the reading it starts from, and an optional completed gap for
 * this exact pair and step.at's unchanged bones; freshly measured when absent.
 */
export function prepareHumanFitPairRow(
  step: Pick<IHumanBodyFitRowsStep, "units" | "index">,
  moves: readonly IAutoMovieMotionHumanJacobian.IMotion["moves"][],
  pair: IHumanFitPairsPair,
  band: number,
  mm: number,
): (
  step: Pick<IHumanBodyFitRowsStep, RowStep>,
  prepared?: IHumanFitPairsGap,
) => IHumanBodyFitRowsRead {
  const units: readonly number[] = step.units;
  const index: readonly number[] = step.index;
  const key: string = `pair:${pair.a.bone}:${pair.b.bone}`;
  const gap = prepareHumanFitPairGap(pair);
  const velocities = moves.map((moved) => ({
    a: prepareHumanJacobianVelocity(moved, pair.a.bone),
    b: prepareHumanJacobianVelocity(moved, pair.b.bone),
  }));
  return (
    step: Pick<IHumanBodyFitRowsStep, RowStep>,
    prepared?: IHumanFitPairsGap,
  ): IHumanBodyFitRowsRead => {
    const current: IHumanBodyFitRowsReading = step.at;
    const g: IHumanFitPairsGap = prepared ?? gap(current.bones);
    const distance: number = g.distance;
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(g.a, g.b),
    );
    return {
      row: {
        key,
        index,
        coef: step.motions.map(
          (motion: IAutoMovieMotionHumanJacobian.IMotion, i: number): number =>
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(
                velocities[i]!.a(motion, g.a),
                velocities[i]!.b(motion, g.b),
              ),
              normal,
            ) *
            units[i]! *
            mm,
        ),
        l: (-distance - band) * mm,
        u: Infinity,
        weight: step.price,
      },
      f: (r: IHumanBodyFitRowsReading): number =>
        r === current ? distance : gap(r.bones).distance,
    };
  };
}

type RowStep = "at" | "motions" | "price";
