/**
 * Order the places of a sheet so that taking out one after the other ties few new ones to each other.
 *
 * The next one is always that which is tied to the fewest others by then, the first of them where several are.
 *
 * @param rows Where the ties of each place begin.
 * @param columns Three times the other place of each tie, the place itself included.
 * @returns The places in their order.
 * @reference A. George and J. W. H. Liu, The evolution of the minimum degree ordering algorithm, SIAM Review 31, 1989
 */
export function orderSheet(rows: Int32Array, columns: Int32Array): Int32Array {
  const count: number = rows.length - 1;
  const beside: Set<number>[] = Array.from({ length: count }, (_, node) => {
    const own: Set<number> = new Set(
      Array.from(
        columns.subarray(rows[node]!, rows[node + 1]!),
        (other) => other / 3,
      ),
    );
    own.delete(node);
    return own;
  });
  const left: Set<number> = new Set(beside.keys());
  return Int32Array.from({ length: count }, () => {
    let next: number = -1;
    for (const node of left)
      if (
      next < 0 || beside[node]!.size < beside[next]!.size
    )
      next = node;
    left.delete(next);
    for (const a of beside[next]!) {
      beside[a]!.delete(next);
      for (const b of beside[next]!) if (b !== a) beside[a]!.add(b);
    }
    return next;
  });
}
