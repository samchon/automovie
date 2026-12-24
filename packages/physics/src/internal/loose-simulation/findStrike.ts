import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { stepLoose } from "./stepLoose";

/** Seconds to which an impact is known. At 10 m/s both then overlap by a hundredth of a millimetre. */
const KNOWN: number = 1 / 1_048_576;

/**
 * Find the step that ends where two solids first strike each other.
 *
 * The step is halved, and each half is made from the same begin while nothing pushes that
 * was not in touch before. So the state at the impact follows the same laws as any other.
 *
 * @param end A second at which they overlap.
 * @param budget Operations that are left. They are counted down.
 * @returns The step, or the greatest change in metres of one that did not settle.
 */
export function findStrike(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  second: number,
  end: number,
  budget: { left: number },
): IAutoMovieStagingResult<ILooseStep | number> {
  let [low, high]: [number, number] = [second, end];
  let found = stepLoose(one, span, from, second, end, true);
  while (found.success && typeof found.value !== "number") {
    budget.left -= found.value.work;
    if (high - low <= KNOWN || budget.left < 0) return found;
    const middle: number = (low + high) / 2;
    const read = stepLoose(one, span, from, second, middle, true);
    if (read.success && typeof read.value !== "number" && !read.value.hits.some(({ strikes }) => strikes)) {
      budget.left -= read.value.work;
      low = middle;
      continue;
    }
    high = middle;
    found = read;
  }
  return found;
}
