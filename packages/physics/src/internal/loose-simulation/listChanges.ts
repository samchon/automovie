import { listJumps } from "../influence/listJumps";
import type { ILooseCase } from "./ILooseCase";
import { leavesOf } from "./leavesOf";
import { listPassed } from "./listPassed";

/** List the seconds at which something that is known begins, ends or jumps, in no order. */
export function listChanges(
  { props: { contacts, changes, supports, interval: { start, end: stop } }, matters, unlinks, movers, holds, laws, pushes, rigids, shifts, poses, locks, drives }: ILooseCase,
): readonly number[] {
  const jumps = (source: Parameters<typeof listJumps>[0]): number[] => listJumps(source, start, stop);
  return [
    ...(supports ?? []).flatMap(({ during, closes }) =>
      closes ? [during.start, during.start + closes, during.end] : [during.start, during.end]),
    ...[...holds, ...locks, ...drives, ...contacts, ...changes.filter((
      change,
    ) => change.type !== "cut"), ...laws.map((
      { law },
    ) => law)].flatMap((
      { during },
    ) => [during.start, during.end]),
    ...matters.flatMap(({ mesh: { sides } }) => sides.map(({ second }) => second)),
    ...unlinks.map(({ second }) => second),
    ...[...movers, ...shifts].flatMap(({ move }) => jumps(move)),
    ...holds.flatMap(({ rows }) => rows.flatMap(({ least, most }) => [...jumps(least), ...jumps(most)])),
    ...holds.flatMap(({ a, b, over }) => [a, ...(over ?? []), b].flatMap((
      end,
    ) => leavesOf(end)).flatMap((
      { along },
    ) => (along ? [...listPassed(along, start, stop), ...jumps(along.at)] : []))),
    ...[...laws, ...pushes].flatMap(({ law }) => jumps(law.size)),
    ...laws.flatMap(({ law }) =>
      law.type === "fluid" && law.level ? jumps(law.level) : [],
    ),
    ...pushes.flatMap(({ law: { type, during } }) => (type === "impulse" ? [during.start] : [during.start, during.end])),
    ...holds.flatMap(({ yields }) => jumps(yields?.size ?? null)),
    ...poses.flatMap(({ led }) => led.flatMap(({ curve }) => jumps(curve))),
    ...drives.flatMap(({ wanted }) => jumps(wanted)),
    ...rigids.flatMap(({ outside }) => outside?.jumps ?? []),
  ];
}
