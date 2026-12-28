import { preparePivots } from "./preparePivots";

/**
 * Order the places of a sheet so that taking out one after the other ties few new ones to each other.
 *
 * The next one is always that which is tied to the fewest others by then, the first of them where several are.
 * Uses a tournament tree (`preparePivots`) so each elimination updates only the eliminated vertex and its
 * surviving neighbours in `O(log V)` instead of scanning all remaining vertices.
 *
 * @param rows Where the ties of each place begin.
 * @param columns Three times the other place of each tie, the place itself included.
 * @returns The places in their order.
 * @reference A. George and J. W. H. Liu, The evolution of the minimum degree ordering algorithm, SIAM Review 31, 1989
 */
export function orderSheet(rows: Int32Array, columns: Int32Array): Int32Array {
  const count: number = rows.length - 1;
  if (count <= 0) return new Int32Array(0);
  const beside: Set<number>[] = Array.from({ length: count }, () => new Set<number>());
  for (let node: number = 0; node < count; ++node) {
    for (let slot: number = rows[node]!; slot < rows[node + 1]!; ++slot) {
      const other: number = columns[slot]! / 3;
      if (other === node) continue;
      beside[node]!.add(other);
      beside[other]!.add(node);
    }
  }
  const leaves: number[] = new Array<number>(count).fill(0);
  const degrees: number[] = beside.map((own) => own.size);
  const pick: (changed: readonly number[]) => number = preparePivots(leaves, degrees);
  const order: Int32Array = new Int32Array(count);
  let changed: number[] = [];
  for (let step: number = 0; step < count; ++step) {
    const next: number = pick(changed);
    order[step] = next;
    changed = [];
    const neighbours: Set<number> = beside[next]!;
    for (const a of neighbours) {
      const own: Set<number> = beside[a]!;
      own.delete(next);
      for (const b of neighbours) if (b !== a) own.add(b);
      degrees[a] = own.size;
      changed.push(a);
    }
  }
  return order;
}
