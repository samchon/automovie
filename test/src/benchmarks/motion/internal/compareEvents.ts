import type { IMotionEvent } from "../IMotionEvent.ts";
import type { IMotionRow } from "../IMotionRow.ts";

/**
 * Compare the `events` of two rows of one input, for the `compare` of a workload.
 *
 * The first event of a kind between the same two is held against the first one of the other row,
 * the second against the second, and so on. An event that only one row has is a fault. So is
 * one whose instant moved by more than the `eventTolerance` of the newer row, the seconds
 * within which the solver itself takes two instants for one. A newer row without that number
 * has a fault for every pair of events.
 */
export function compareEvents(base: IMotionRow, head: IMotionRow): readonly string[] {
  const [former, latter] = [base, head].map(group) as [Groups, Groups];
  const tolerance: number = typeof head.eventTolerance === "number" ? head.eventTolerance : Number.NaN;
  return [...new Set([...former.keys(), ...latter.keys()])].flatMap((name: string): string[] => {
    const [before, after] = [former.get(name) ?? [], latter.get(name) ?? []];
    return Array.from({ length: Math.max(before.length, after.length) }, (_: unknown, order: number): string[] => {
      const [old, now] = [before[order], after[order]];
      if (old === undefined) return [`${name}: event ${order + 1} at ${now} s is new`];
      if (now === undefined) return [`${name}: event ${order + 1} at ${old} s is gone`];
      // Written so that a second or a tolerance that is no number is a fault too.
      return Math.abs(now - old) <= tolerance
        ? []
        : [`${name}: event ${order + 1} moved from ${old} s to ${now} s, and the tolerance is ${tolerance} s`];
    }).flat();
  });
}

/** Seconds in order of time, by what happens to whom with whom. */
type Groups = ReadonlyMap<string, readonly number[]>;

function group({ events = [] }: IMotionRow): Groups {
  const groups: Map<string, number[]> = new Map();
  for (const { second, kind, subject, counterpart } of events as readonly IMotionEvent[]) {
    const name: string = [kind, subject, counterpart ?? "nobody"].join(" / ");
    const seconds: number[] | undefined = groups.get(name);
    if (seconds === undefined) groups.set(name, [second]);
    else seconds.push(second);
  }
  for (const seconds of groups.values()) seconds.sort((a: number, b: number): number => a - b);
  return groups;
}
