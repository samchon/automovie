import type { IHumanBodyFitRowsRead } from "./IHumanBodyFitRowsRead";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";
import { humanBodyFitRowsLow } from "./humanBodyFitRowsLow";

/*
 * The floor's rows under the support candidates given one: none under the
 * floor.
 * Parameter step: The step.
 * Parameter rowed: The candidates, as indices into the reading's heights.
 * Returns: One row per candidate.
 */
export function humanBodyFitFloorRows(step: IHumanBodyFitRowsStep, rowed: ReadonlySet<number>): IHumanBodyFitRowsRead[] {
  const all: readonly number[] = step.index;
  return Array.from(
    rowed,
    (s: number): IHumanBodyFitRowsRead => ({
      row: {
        key: `low:${s}`,
        index: all,
        coef: humanBodyFitRowsLow(step, s),
        l: (-step.at.heights[s]! - HUMAN_BODY_FIT_BAND) * HUMAN_BODY_FIT_MM,
        u: Infinity,
        weight: step.price,
      },
      f: (r: IHumanBodyFitRowsReading): number => r.heights[s]!,
    }),
  );
}
