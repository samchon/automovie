import type { IElimination } from "./IElimination";

/**
 * Order the nodes of a sparse system so that few new blocks appear.
 *
 * The node with the fewest neighbours goes first. A chain and a tree then get no new block
 * beside those between a condition and the next one. A condition has no number of its own on
 * the diagonal, so it waits until one of the places that it joins is gone.
 *
 * @param sizes Unknowns of each node.
 * @param conditions Whether a node is a condition and no place.
 * @param joints Pairs of nodes that share a block.
 * @reference Tinney and Walker, Direct solutions of sparse network equations by optimally
 *   ordered triangular factorization, Proc. IEEE 55, 1967. Places and pulls in one system
 *   after Deul, Kugelstadt, Weiler and Bender, Direct position-based solver for stiff rods,
 *   Comput. Graph. Forum 37, 2018.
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
  const free: boolean[] = conditions.map((condition) => !condition);
  const gone: boolean[] = sizes.map(() => false);
  const order: number[] = [];
  const later: (readonly number[])[] = sizes.map(() => []);
  while (order.length < nodes) {
    let next: number = -1;
    for (let node: number = 0; node < nodes; ++node)
      if (!gone[node] && free[node] && (next < 0 || near[node].size < near[next].size)) next = node;
    // Only conditions without a place are left. They are singular and found so later.
    if (next < 0) next = gone.indexOf(false);
    const rest: readonly number[] = [...near[next]].sort((a, b) => a - b);
    for (const a of rest) {
      near[a].delete(next);
      free[a] = true;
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
    const wide: number = later[node].reduce((sum, other) => sum + sizes[other], sizes[node]);
    work += sizes[node] * wide * wide;
    for (const other of later[node]) {
      place(node, other);
      place(other, node);
      for (const third of later[node]) place(other, third);
    }
  }
  return { sizes, starts, unknowns, order, later, offsets, numbers, work };
}
