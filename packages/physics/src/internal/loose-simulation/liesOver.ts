import type { ILooseMatter } from "./ILooseMatter";

/**
 * Tell which sheet is stated to lie on which, directly or through others.
 *
 * The sheets that one names belong to its own rig. Two of which each lies on the other are not told apart.
 *
 * @returns The upper one times the count of all matters plus the lower one, for each two.
 */
export function liesOver(
  matters: readonly Pick<ILooseMatter, "index" | "declared">[],
): ReadonlySet<number> {
  const count: number = matters.length;
  const below: readonly (readonly number[])[] = matters.map(
    ({ index, declared }) => (declared.type === "sheet" && declared.over
      ? matters.flatMap((other, number) => (other.index === index && declared.over!.includes(other.declared.id) ? [number] : []))
      : []),
  );
  const found: Set<number> = new Set();
  for (const upper of matters.keys()) {
    const seen: Set<number> = new Set();
    const waiting: number[] = [...below[upper]];
    for (let lower = waiting.pop(); lower !== undefined; lower = waiting.pop()) {
      if (seen.has(lower)) continue;
      seen.add(lower);
      waiting.push(...below[lower]);
    }
    for (const lower of seen) found.add(upper * count + lower);
  }
  return new Set(
    [...found].filter(
      (key) => !found.has((key % count) * count + Math.floor(key / count)),
    ),
  );
}
