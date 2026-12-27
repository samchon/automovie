import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { SAME } from "./SAME";

/** Tell what happens at different instants in two movements. */
export function compareInstants(
  { before, after }: AutoMoviePhysicsLooseSimulation.ICompared,
): readonly AutoMoviePhysicsLooseSimulation.IDifference[] {
  const [former, latter] = [group(before), group(after)];
  return [...new Set([...former.keys(), ...latter.keys()])].flatMap((
    name: string,
  ) => {
    const [old, now] = [former.get(name) ?? [], latter.get(name) ?? []];
    return Array.from({ length: Math.max(old.length, now.length) }, (
      _,
      order: number,
    ): AutoMoviePhysicsLooseSimulation.IDifference => ({
      name, order, before: old[order] ?? null, after: now[order] ?? null,
    })).filter(({ before: one, after: other }): boolean =>
      // Written so that a second that is no number is a difference too.
      one === null || other === null || !(Math.abs(other - one) <= SAME));
  });
}

/** The seconds of each name in order of time. */
function group(
  instants: readonly AutoMoviePhysicsLooseSimulation.IInstant[],
): ReadonlyMap<string, readonly number[]> {
  const groups: Map<string, number[]> = new Map();
  for (const { name, second } of instants) {
    const seconds: number[] | undefined = groups.get(name);
    if (seconds === undefined) groups.set(name, [second]);
    else seconds.push(second);
  }
  for (const seconds of groups.values())
    seconds.sort((
    a: number,
    b: number,
  ): number => a - b);
  return groups;
}
