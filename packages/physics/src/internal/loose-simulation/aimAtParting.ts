import type { ILooseParting } from "./ILooseParting";

/**
 * Tell where the next step ends on the way to the second at which a hold or a joint parts.
 *
 * In a small step a load grows evenly, so the loads at both ends tell when it reaches what is borne. The step ends
 * half of the finest length before that, and the one behind it is as short as the finest. Behind a try that left more
 * than half of the time, and where a load is not known, the middle is taken, so that no course of a load needs more
 * than twice the steps of halving.
 *
 * @param begin The begin of the step, at which nothing parted yet.
 * @param loaded What the hold or the joint got there, over what it bears, or `null` where it is not known.
 * @param parting The earliest known second at which it parts.
 * @param finest Greatest length of the step in which it parts.
 */
export function aimAtParting(
  begin: number,
  loaded: number | null,
  { second, loaded: beyond, isSlow }: ILooseParting,
  finest: number,
): number {
  const open: number = second - begin;
  if (open <= finest) return second;
  if (loaded !== null && beyond !== null && !isSlow && open > 2 * finest) {
    const share: number = (1 - loaded) / (beyond - loaded);
    if (loaded <= 1 && share <= 1)
      return begin + Math.min(open - finest, Math.max(finest, open * share - finest / 2));
  }
  return begin + open / 2;
}
