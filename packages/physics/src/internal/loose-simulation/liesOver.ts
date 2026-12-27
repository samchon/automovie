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
  const names = new Map<number, Map<string, number[]>>();
  for (const [number, { index, declared }] of matters.entries()) {
    let own = names.get(index);
    if (!own) {
      own = new Map();
      names.set(index, own);
    }
    const previous = own.get(declared.id);
    if (previous) previous.push(number);
    else own.set(declared.id, [number]);
  }
  const below: readonly (readonly number[])[] = matters.map(
    ({ index, declared }) => {
      if (declared.type !== "sheet" || !declared.over) return [];
      const own = names.get(index)!;
      return [...new Set(declared.over)].flatMap((id) => own.get(id) ?? []).sort(
        (a, b) => a - b,
      );
    },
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
