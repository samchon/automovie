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
 * @param lasts As that of {@link stepLoose}.
 * @returns The step, or the greatest change in metres of one that did not settle.
 */
export function findStrike(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  second: number,
  end: number,
  budget: { left: number },
  lasts: number | null,
): ILooseStep | number {
  let [low, high]: [number, number] = [second, end];
  let found: ILooseStep | number = stepLoose(
    one,
    span,
    from,
    second,
    end,
    true,
    budget,
    lasts,
  );
  while (typeof found !== "number") {
    if (high - low <= KNOWN) return found;
    const middle: number = (low + high) / 2;
    const read: ILooseStep | number = stepLoose(
      one,
      span,
      from,
      second,
      middle,
      true,
      budget,
      lasts,
    );
    if (typeof read !== "number" && !read.hits.some(({ strikes }) => strikes)) {
      low = middle;
      continue;
    }
    high = middle;
    found = read;
  }
  return found;
}
