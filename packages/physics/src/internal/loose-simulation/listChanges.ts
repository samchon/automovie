import { listJumps } from "../influence/listJumps";
import type { ILooseCase } from "./ILooseCase";

/** List the seconds at which something that is known begins, ends or jumps, in no order. */
export function listChanges({ props: { contacts, changes }, movers, holds, laws, rigids, shifts }: ILooseCase): readonly number[] {
  return [
    ...[...holds, ...contacts, ...changes.filter((change) => change.type !== "cut"), ...laws.map(({ law }) => law)].flatMap(({ during }) => [during.start, during.end]),
    ...[...movers, ...shifts].flatMap(({ move }) => listJumps(move)),
    ...laws.flatMap(({ law }) => listJumps(law.size)),
    ...rigids.flatMap(({ outside }) => outside?.jumps ?? []),
  ];
}
