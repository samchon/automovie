/**
 * Choose the next block in a sparse elimination. Each branch keeps the better
 * of its two children, so only ancestors of a changed leaf need another comparison.
 *
 * Blocks with a spare place (or just enough places) come first, by degree.
 * Otherwise prefer the smallest shortage. The original block index settles ties.
 *
 * @param leaves Places left after each candidate consumes its conditions.
 * @param degrees Number of remaining neighbours. Both arrays change at elimination.
 */
export function preparePivots(
  leaves: readonly number[],
  degrees: readonly number[],
): (changed: readonly number[]) => number {
  const count: number = leaves.length;
  const tree: Int32Array = new Int32Array(2 * count);
  for (let i: number = 0; i < count; ++i) tree[count + i] = i;
  for (let i: number = count - 1; i > 0; --i) choose(i);
  return (changed) => {
    for (const node of changed) update(node);
    const first: number = tree[1]!;
    tree[count + first] = -1;
    update(first);
    return first;
  };

  function update(node: number): void {
    for (
      let i: number = Math.floor((count + node) / 2);
      i > 0;
      i = Math.floor(i / 2)
    )
      choose(i);
  }

  function choose(at: number): void {
    const a: number = tree[2 * at]!;
    const b: number = tree[2 * at + 1]!;
    if (a < 0 || b < 0) {
      tree[at] = Math.max(a, b);
      return;
    }
    const left: number = leaves[a]!;
    const right: number = leaves[b]!;
    const difference: number = left < 0 || right < 0
      ? right - left
      : degrees[a]! - degrees[b]!;
    tree[at] = difference === 0 ? Math.min(a, b) : difference < 0 ? a : b;
  }
}
