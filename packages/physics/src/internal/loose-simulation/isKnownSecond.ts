import { listJumps } from "../influence/listJumps";
import type { ILooseCase } from "./ILooseCase";
import { SAME } from "./SAME";
import { leavesOf } from "./leavesOf";
import { listPassed } from "./listPassed";

/** Whether something that is known begins, ends or jumps at a second. */
export function isKnownSecond(one: ILooseCase, second: number): boolean {
  const hits = (value: number): boolean => Math.abs(value - second) <= SAME;
  const hitsList = (values: readonly number[]): boolean => {
    for (let i: number = 0; i < values.length; ++i)
      if (hits(values[i]!)) return true;
    return false;
  };
  const {
    props: { contacts, changes },
    matters,
    unlinks,
    movers,
    holds,
    laws,
    pushes,
    rigids,
    shifts,
    poses,
    locks,
    drives,
  } = one;

  // Check cheap O(1) interval endpoints and timestamps first before scanning curves.
  if (one.props.releasedSupportAt === second && second === one.props.interval.start) return true;
  for (const { during, closes } of one.props.supports ?? [])
    if (hits(during.start) || hits(during.end) || (closes && hits(during.start + closes))) return true;
  for (const { during } of holds)
    if (hits(during.start) || hits(during.end)) return true;
  for (const { during } of locks)
    if (hits(during.start) || hits(during.end)) return true;
  for (const { during } of drives)
    if (hits(during.start) || hits(during.end)) return true;
  for (const { during } of contacts)
    if (hits(during.start) || hits(during.end)) return true;
  for (const change of changes)
    if (change.type !== "cut" && (hits(change.during.start) || hits(change.during.end)))
      return true;
  for (const { law: { during } } of laws)
    if (hits(during.start) || hits(during.end)) return true;
  for (const { law: { type, during } } of pushes)
    if (hits(during.start) || (type !== "impulse" && hits(during.end)))
      return true;
  for (const { mesh: { sides } } of matters)
    for (const { second: s } of sides) if (hits(s)) return true;
  for (const { second: s } of unlinks) if (hits(s)) return true;
  for (const { outside } of rigids) {
    if (!outside) continue;
    const { jumps } = outside;
    let lo = 0;
    let hi = jumps.length;
    while (lo < hi) {
      const middle = lo + Math.floor((hi - lo) / 2);
      const value = jumps[middle]!;
      if (hits(value)) return true;
      if (value < second) lo = middle + 1;
      else hi = middle;
    }
  }

  const jumps = (source: Parameters<typeof listJumps>[0]): boolean =>
    hitsList(listJumps(source, second - SAME, second + SAME));
  // Curve jump and cord-crossing checks run only when no cheap endpoint matched.
  for (const { move } of movers) if (jumps(move)) return true;
  for (const { move } of shifts) if (jumps(move)) return true;
  for (const { rows } of holds)
    for (const { least, most } of rows)
      if (jumps(least) || jumps(most)) return true;
  for (const { yields } of holds)
    if (yields && jumps(yields.size)) return true;
  for (const { law } of laws) if (jumps(law.size)) return true;
  for (const { law } of pushes) if (jumps(law.size)) return true;
  for (const { led } of poses)
    for (const { curve } of led) if (jumps(curve)) return true;
  for (const { wanted } of drives) if (jumps(wanted)) return true;
  for (const { a, b, over } of holds) {
    for (const end of [a, ...(over ?? []), b])
      for (const { along } of leavesOf(end))
        if (along && (jumps(along.at) || hitsList(listPassed(along, second - SAME, second + SAME))))
          return true;
  }
  return false;
}
