import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { measureApart } from "./measureApart";
import { stepLoose } from "./stepLoose";

/**
 * Tell by how many metres a step misses the laws, by making it again in two halves.
 *
 * Right after a jump of the speeds a step looks back over one place. Its error is of second order,
 * so two halves have half of it, and the whole error is twice what both ways differ. A step of
 * the second order misses by less than that.
 *
 * @param from The state at the begin of the step.
 * @param second Its begin.
 * @param step The step that was made at once, before any impact at its end.
 * @param opens Whether what would strike pushes nothing yet, as in that step.
 * @param budget Operations that are left. They are counted down.
 * @returns `null` when one of the halves did not settle.
 * @reference Hairer, Nørsett and Wanner, Solving Ordinary Differential Equations I, 2nd edition,
 *   1993, section II.4: the error of a step from two steps of half its length.
 */
export function halveStep(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  second: number,
  step: ILooseStep,
  opens: boolean,
  budget: { left: number },
): IAutoMovieStagingResult<number | null> {
  const middle: number = second + step.length / 2;
  let state: ILooseState = from;
  for (const [begin, end] of [[second, middle], [middle, step.second]]) {
    const read = stepLoose(one, span, state, begin, end, opens);
    if (!read.success) return read;
    if (typeof read.value === "number") return { success: true, value: null };
    budget.left -= read.value.work;
    ({ state } = read.value);
  }
  return { success: true, value: 2 * measureApart(one, step.state, state) };
}
