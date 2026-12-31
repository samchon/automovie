import { upperSum } from "../clearance/upperSum";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { listNearPairs } from "./listNearPairs";

/**
 * Tell whether a step may have brought together a pair that was left out of it.
 *
 * Such a pair was farther apart at the begin than what was looked at. Where both sides went no farther than that, they
 * did not meet. Else a list that looks as far as they went tells whether anything new is in reach, since what goes
 * side by side goes far and comes no nearer.
 *
 * @param frames The link of each solid at the begin.
 * @param listed What {@link listNearPairs} found for the step.
 * @param nearing Metres by which two surfaces came nearer at most, from {@link prepareNearing}.
 */
export function reachesOthers(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  frames: readonly Float64Array[],
  second: number,
  length: number,
  listed: ReturnType<typeof listNearPairs>,
  nearing: number,
): boolean {
  if (nearing <= listed.near) return false;
  const known: ReadonlySet<ILoosePair | ILooseMeet> = new Set([
    ...listed.pairs.map(({ pair }) => pair),
    ...listed.meets.map(({ meet }) => meet),
  ]);
  // Distances that the steps follow belong to the list of the step, so this one reads its own.
  const { pairs, meets } = listNearPairs(one, { ...span, searched: undefined }, from, frames, second, length, {
    pointStart: 0,
    pointEnd: one.strung,
    includeRigids: true,
    least: upperSum(nearing, one.distance),
  });
  return pairs.some(({ pair }) => !known.has(pair)) || meets.some(({ meet }) => !known.has(meet));
}
