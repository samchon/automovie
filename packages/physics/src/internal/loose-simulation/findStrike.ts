import type { ILooseCase } from "./ILooseCase";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { readMeets } from "./readMeets";
import { stepLoose } from "./stepLoose";

/** Least share of a step that goes by before an impact, so that a stretch ends after a known number of them while honoring tight distance tolerances. */
const LEAST: number = 1 / 256;

/**
 * Make the step that ends where two solids first strike each other.
 *
 * In a small step two solids near each other evenly, so their distance at its begin and their depth at its end
 * tell the second of the touch. The step is made once more up to there, while nothing pushes that
 * was not in touch before. It aims at a depth of half of the tolerance, so that they do touch.
 *
 * @param end A second at which they overlap.
 * @param budget Operations that are left. They are counted down.
 * @returns The step, or `null` when it has no answer.
 */
export function findStrike(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  second: number,
  end: number,
  budget: { left: number },
): ILooseStep | null {
  const whole: ILooseStep | null = stepLoose(
    one,
    span,
    from,
    second,
    end,
    true,
    budget,
  );
  if (!whole) return null;
  const depths: Map<ILooseHit["meet"], number> = new Map();
  for (const { meet, sinks, strikes } of whole.hits)
    if (strikes) depths.set(meet, Math.max(depths.get(meet) ?? 0, sinks));
  const near = readMeets(
    one,
    [...depths.keys()],
    from.places,
    from.rigids,
    second,
    from.spots,
  );
  const share: number = near.reduce((least, { meet, gap }) => {
    const depth: number = depths.get(meet)!;
    return gap >= 0 && gap + depth > 0
      ? Math.min(least, (gap + one.distance / 2) / (gap + depth))
      : least;
  }, 1);
  if (share >= 1) return whole;
  const read: ILooseStep | null = stepLoose(
    one,
    span,
    from,
    second,
    second + Math.max(LEAST, share) * (end - second),
    true,
    budget,
  );
  return read?.hits.some(({ strikes }) => strikes) ? read : whole;
}
