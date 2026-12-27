import type { ILooseCase } from "./ILooseCase";
import type { ILooseGap } from "./ILooseGap";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { placeLooseLinks } from "./placeLooseLinks";
import { readMeetGaps } from "./readMeetGaps";
import { stepLoose } from "./stepLoose";

/** Least share of a step that goes by before an impact, guaranteeing forward clock progress while honoring tight distance tolerances. */
const LEAST: number = 1 / 1_048_576;

/**
 * Make the step that ends where two solids first strike each other.
 *
 * In a small step two solids near each other evenly, so their distance at its begin and their depth at its end
 * tell the second of the touch. The step is made once more up to there, while nothing pushes that
 * was not in touch before. It aims at a depth of half of the tolerance, so that they do touch. A step
 * that ends no deeper than the tolerance ends at the touch already and stays whole, so a run that is
 * made again up to a strike ends at that strike.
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
  const near: readonly ILooseGap[] = depths.size > 0
    ? readMeetGaps(
        one,
        [...depths.keys()],
        placeLooseLinks(one, from.places, from.rigids, second),
      )
    : [];
  const share: number = near.reduce((least, { meet, gap }) => {
    const depth: number = depths.get(meet)!;
    return gap >= 0 && gap + depth > 0
      ? Math.min(least, (gap + one.distance / 2) / (gap + depth))
      : least;
  }, 1);
  const maxSinks = (step: ILooseStep): number => {
    let most: number = 0;
    for (const { strikes, sinks } of step.hits)
      if (strikes && sinks > most) most = sinks;
    return most;
  };
  const wholeSinks: number = maxSinks(whole);
  if (wholeSinks <= one.distance) return whole;
  const duration: number = end - second;
  let low: number = 0;
  let high: number = 1;
  let best: ILooseStep = whole;
  let bestSinks: number = wholeSinks;
  let trialShare: number = share < 1 ? Math.max(LEAST, share) : 0.5;
  for (let attempt: number = 0; attempt < MAX_REFINE; ++attempt) {
    const stop: number = second + trialShare * duration;
    if (!(stop > second && stop < end)) break;
    const read: ILooseStep | null = stepLoose(
      one,
      span,
      from,
      second,
      stop,
      true,
      budget,
    );
    if (budget.left < 0) return null;
    if (read && read.hits.some(({ strikes }) => strikes)) {
      const readSinks: number = maxSinks(read);
      if (readSinks <= one.distance) return read;
      // Linearly extrapolate penetration back to t = second (`low === 0`): if the
      // implied initial overlap already exceeds `one.distance`, no smaller step can
      // localize the impact within tolerance, so stop without shrinking `best`.
      if (
        low === 0 &&
        trialShare < high &&
        (high * readSinks -
          trialShare * bestSinks) / (high -
          trialShare) > one.distance
      )
        break;
      if (readSinks < bestSinks) {
        best = read;
        bestSinks = readSinks;
      }
      high = trialShare;
      const next: number = Math.max(LEAST, 0.5 * (low + high));
      if (next >= high || high - low <= LEAST) break;
      trialShare = next;
    } else if (read === null) {
      break;
    } else {
      low = trialShare;
      const next: number = 0.5 * (low + high);
      if (next <= low || next >= high || high - low <= LEAST) break;
      trialShare = next;
    }
  }
  return best;
}

/** Maximum refinement attempts after the initial secant estimate if curved motion misses or overshoots distance tolerance. */
const MAX_REFINE: number = 10;
