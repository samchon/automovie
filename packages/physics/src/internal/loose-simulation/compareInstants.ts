import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { SAME } from "./SAME";

/** Tell what happens at different instants in two movements. */
export function compareInstants(
  { before, after }: AutoMoviePhysicsLooseSimulation.ICompared,
): readonly AutoMoviePhysicsLooseSimulation.IDifference[] {
  const former = group(before);
  const latter = group(after);
  const changes: AutoMoviePhysicsLooseSimulation.IDifference[] = [];
  for (const [name, old] of former) compare(name, old, latter.get(name));
  for (const [name, now] of latter)
    if (!former.has(name)) compare(name, undefined, now);
  return changes;

  function compare(name: string, old?: readonly number[], now?: readonly number[]): void {
    const count = Math.max(old?.length ?? 0, now?.length ?? 0);
    for (let order = 0; order < count; ++order) {
      const a = old?.[order] ?? null;
      const b = now?.[order] ?? null;
      if (a === null || b === null || Math.abs(b - a) > SAME)
        changes.push({ name, order, before: a, after: b });
    }
  }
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
