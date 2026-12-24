import type { IElimination } from "./IElimination";

/**
 * Order the nodes of a sparse system so that few new blocks appear.
 *
 * The node with the fewest neighbours goes first. A chain and a tree then get no new block
 * beside those between a condition and the next one.
 *
 * A condition has no number of its own on the diagonal. It gets one from a place that is gone
 * before it, and that place then serves no other one. Two pieces of a straight cord pull a point
 * along one line, so the second of them has to wait for its next point.
 *
 * @param sizes Unknowns of each node.
 * @param conditions Whether a node is a condition and no place.
 * @param joints Pairs of nodes that share a block.
 * @reference Tinney and Walker, Direct solutions of sparse network equations by optimally
 *   ordered triangular factorization, Proc. IEEE 55, 1967.
 * @reference Deul, Kugelstadt, Weiler and Bender, Direct position-based solver for stiff rods,
 *   Comput. Graph. Forum 37, 2018: places and pulls in one system.
 */
export function prepareElimination(
  sizes: readonly number[],
  conditions: readonly boolean[],
  joints: readonly (readonly [number, number])[],
): IElimination {
  const nodes: number = sizes.length;
  const near: readonly Set<number>[] = sizes.map(() => new Set<number>());
  for (const [a, b] of joints) {
    if (a === b) continue;
    near[a].add(b);
    near[b].add(a);
  }
  /** What is gone hangs together in groups. So many places of each serve no condition yet. */
  const spare: number[] = [];
  /** The groups beside each node. */
  const beside: readonly Set<number>[] = sizes.map(() => new Set<number>());
  function leaves(node: number): number {
    return [...beside[node]].reduce(
      (sum, group) => sum + spare[group],
      conditions[node] ? -1 : 1,
    );
  }
  const gone: boolean[] = sizes.map(() => false);
  const order: number[] = [];
  const later: (readonly number[])[] = sizes.map(() => []);
  while (order.length < nodes) {
    let next: number = -1;
    let short: number = -1;
    for (let node: number = 0; node < nodes; ++node) {
      if (gone[node]) continue;
      if (leaves(node) >= 0) {
        if (next < 0 || near[node].size < near[next].size) next = node;
      } else if (short < 0 || leaves(node) > leaves(short)) short = node;
    }
    // Only conditions are left that hold something twice. Without a give they are singular and found so later.
    if (next < 0) next = short;
    const rest: readonly number[] = [...near[next]].sort((a, b) => a - b);
    const group: number = spare.push(leaves(next)) - 1;
    const joined: readonly number[] = [...beside[next]];
    for (const a of rest) {
      near[a].delete(next);
      for (const one of joined) beside[a].delete(one);
      beside[a].add(group);
      for (const b of rest) if (a !== b) near[a].add(b);
    }
    gone[next] = true;
    order.push(next);
    later[next] = rest;
  }

  const starts: number[] = [];
  let unknowns: number = 0;
  for (const size of sizes) {
    starts.push(unknowns);
    unknowns += size;
  }
  const offsets: Map<number, number> = new Map();
  let numbers: number = 0;
  let work: number = 0;
  function place(row: number, column: number): void {
    const key: number = row * nodes + column;
    if (offsets.has(key)) return;
    offsets.set(key, numbers);
    numbers += sizes[row] * sizes[column];
  }
  for (const node of order) {
    place(node, node);
    const wide: number = later[node].reduce(
      (sum, other) => sum + sizes[other],
      sizes[node],
    );
    work += sizes[node] * wide * wide;
    for (const other of later[node]) {
      place(node, other);
      place(other, node);
      for (const third of later[node]) place(other, third);
    }
  }
  return { sizes, starts, unknowns, order, later, offsets, numbers, work };
}
