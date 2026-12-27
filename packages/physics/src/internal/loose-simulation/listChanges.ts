import { listJumps } from "../influence/listJumps";
import type { ILooseCase } from "./ILooseCase";
import { leavesOf } from "./leavesOf";
import { listPassed } from "./listPassed";

/** List the seconds at which something that is known begins, ends or jumps, in no order. */
export function listChanges(
  { props: { contacts, changes }, matters, unlinks, movers, holds, laws, pushes, rigids, shifts, poses, locks, drives }: ILooseCase,
): readonly number[] {
  return [
    ...[...holds, ...locks, ...drives, ...contacts, ...changes.filter((
      change,
    ) => change.type !== "cut"), ...laws.map((
      { law },
    ) => law)].flatMap((
      { during },
    ) => [during.start, during.end]),
    ...matters.flatMap(({ mesh: { sides } }) => sides.map(({ second }) => second)),
    ...unlinks.map(({ second }) => second),
    ...[...movers, ...shifts].flatMap(({ move }) => listJumps(move)),
    ...holds.flatMap(({ rows }) => rows.flatMap(({ least, most }) => [...listJumps(least), ...listJumps(most)])),
    ...holds.flatMap(({ a, b, over }) => [a, ...(over ?? []), b].flatMap((
      end,
    ) => leavesOf(end)).flatMap((
      { along },
    ) => (along ? [...listPassed(along), ...listJumps(along.at)] : []))),
    ...[...laws, ...pushes].flatMap(({ law }) => listJumps(law.size)),
    ...pushes.flatMap(({ law: { type, during } }) => (type === "impulse" ? [during.start] : [during.start, during.end])),
    ...holds.flatMap(({ yields }) => listJumps(yields?.size ?? null)),
    ...poses.flatMap(({ led }) => led.flatMap(({ curve }) => listJumps(curve))),
    ...drives.flatMap(({ wanted }) => listJumps(wanted)),
    ...rigids.flatMap(({ outside }) => outside?.jumps ?? []),
  ];
}
