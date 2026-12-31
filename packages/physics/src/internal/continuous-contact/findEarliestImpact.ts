import type { IEarliestImpact } from "./IEarliestImpact";

/**
 * Find which of several candidates ends an interval first.
 *
 * Each candidate is asked only up to the earliest impact so far. An impact at the start ends the
 * search, since none can come before it. The first of equal impacts counts, one exactly at the end
 * included, and one behind the asked time does not.
 *
 * @param evaluate What a candidate meets from the start until the asked time, or `null` for nothing.
 * @param timeOf Time of an impact on the clock of the interval. One before the start counts as the start.
 * @reference [IPC Toolkit](https://github.com/ipc-sim/ipc-toolkit): the step shortened
 *   pair by pair
 */
export function findEarliestImpact<Impact>(
  count: number,
  start: number,
  end: number,
  evaluate: (index: number, until: number) => Impact | null,
  timeOf: (impact: Impact) => number,
): IEarliestImpact<Impact> {
  let until: number = end;
  let impact: Impact | null = null;
  let index: number | null = null;
  for (let i: number = 0; i < count && (index === null || until > start); ++i) {
    const found: Impact | null = evaluate(i, until);
    if (found === null) continue;
    const time: number = Math.max(start, timeOf(found));
    if (time < until || (index === null && time === until))
      [until, impact, index] = [time, found, i];
  }
  return { end: until, impact, index };
}
