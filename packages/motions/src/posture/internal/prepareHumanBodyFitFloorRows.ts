import type { IHumanBodyFitRowsRead } from "./IHumanBodyFitRowsRead";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";
import { prepareHumanBodyFitRowsLow } from "./prepareHumanBodyFitRowsLow";

/*
 * The floor's rows under the support candidates given one: none under the
 * floor.
 * Parameter fixed: The variables' units and their ordered domain.
 * Returns: The reader of one row per candidate from a step and the candidates, as
 * indices into its reading's heights.
 */
export function prepareHumanBodyFitFloorRows(
  fixed: Pick<IHumanBodyFitRowsStep, "units" | "index">,
): (
  step: Pick<IHumanBodyFitRowsStep, "at" | "motions" | "price">,
  rowed: readonly number[],
) => IHumanBodyFitRowsRead[] {
  const all: readonly number[] = fixed.index;
  const low: ReturnType<typeof prepareHumanBodyFitRowsLow> =
    prepareHumanBodyFitRowsLow(fixed);
  return (
    step: Pick<IHumanBodyFitRowsStep, "at" | "motions" | "price">,
    rowed: readonly number[],
  ): IHumanBodyFitRowsRead[] =>
    Array.from(
      rowed,
      (s: number): IHumanBodyFitRowsRead => ({
        row: {
          key: `low:${s}`,
          index: all,
          coef: low(step, s),
          l: (-step.at.heights[s]! - HUMAN_BODY_FIT_BAND) * HUMAN_BODY_FIT_MM,
          u: Infinity,
          weight: step.price,
        },
        f: prepareHeight(s),
      }),
    );
}

/*
 * A support candidate's height.
 * Parameter s: The candidate.
 * Returns: The reader of its height at a reading.
 */
function prepareHeight(s: number): (r: IHumanBodyFitRowsReading) => number {
  return (r: IHumanBodyFitRowsReading): number => r.heights[s]!;
}
