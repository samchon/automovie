/**
 * Number patches so that those which act on each other stand close, which keeps the factor of their matrix narrow.
 *
 * @param beside For each patch the others that it acts on.
 * @returns The new number of each patch.
 * @reference E. Cuthill and J. McKee, Reducing the bandwidth of sparse symmetric matrices, Proc. 24th ACM National
 *   Conference, 1969: neighbours level by level, those with the fewest neighbours first.
 * @reference A. George and J. W. H. Liu, Computer Solution of Large Sparse Positive Definite Systems, 1981: the same
 *   order reversed, which fills less, begun at an end of the matter.
 */
export function orderPatches(
  beside: readonly ReadonlySet<number>[],
): Uint32Array {
  const count: number = beside.length;
  const seats: Uint32Array = new Uint32Array(count);
  const placed: Uint8Array = new Uint8Array(count);
  const fewest = (a: number, b: number): number => beside[a]!.size - beside[b]!.size ||
    a - b;
  let next: number = count;
  for (const patch of beside.keys()) {
    if (placed[patch]) continue;
    // The last of the widest search lies at an end of the matter, and so does the last one from there.
    let list: number[] = spread(patch);
    list = spread(list.at(-1)!);
    list = spread(list.at(-1)!);
    for (const each of list) {
      placed[each] = 1;
      seats[each] = --next;
    }
  }
  return seats;

  /** All patches that hang together with one, level by level. */
  function spread(from: number): number[] {
    const seen: Set<number> = new Set([from]);
    for (const patch of seen)
      for (const other of [...beside[patch]!].sort(fewest)) seen.add(other);
    return [...seen];
  }
}
