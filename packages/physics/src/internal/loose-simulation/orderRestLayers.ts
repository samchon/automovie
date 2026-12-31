import type { ILooseRule } from "./ILooseRule";

/**
 * Order the parts into the layers in which they settle, those below first.
 *
 * A part joins a layer as soon as all below it are in earlier ones. Each pair of parts is read once, and
 * each part is taken up when the last one below it is, so a chain costs no more than its links.
 *
 * @param count Number of loose parts.
 * @param crosses Pairs of parts that can touch, with the rule that tells which lies still.
 * @returns `null` when no such order exists: a pair exchanges forces both ways, the parts lie over each
 *   other in a circle, or all of them settle together.
 * @reference Kahn, Topological sorting of large networks, Communications of the ACM 5(11), 1962.
 */
export function orderRestLayers(
  count: number,
  crosses: Iterable<{
    readonly first: number;
    readonly second: number;
    readonly rule: Pick<ILooseRule, "still">;
  }>,
): readonly (readonly number[])[] | null {
  const above: Set<number>[] = Array.from({ length: count }, () => new Set<number>());
  /** Number of parts below each one that are in no layer yet. */
  const open: Int32Array = new Int32Array(count);
  for (const { first, second, rule } of crosses) {
    if (first === second) continue;
    if (rule.still === null) return null;
    const lower: number = rule.still === 0 ? first : second;
    const upper: number = rule.still === 0 ? second : first;
    if (above[lower]!.has(upper)) continue;
    above[lower]!.add(upper);
    ++open[upper]!;
  }
  let active: number[] = [];
  for (let matter: number = 0; matter < count; ++matter)
    if (open[matter] === 0) active.push(matter);
  if (active.length === count) return null;
  const layers: number[][] = [];
  let placed: number = 0;
  while (active.length > 0) {
    layers.push(active);
    placed += active.length;
    const next: number[] = [];
    for (const lower of active)
      for (const upper of above[lower]!) {
        --open[upper]!;
        if (open[upper] === 0) next.push(upper);
      }
    active = next;
  }
  return placed === count ? layers : null;
}
