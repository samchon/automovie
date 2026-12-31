import type { IElimination } from "./IElimination";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { preparePivots } from "./preparePivots";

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
  storage?: ILooseWorkspace,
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
  /** Places that each node leaves for a condition, and its neighbours. Only a neighbour that goes changes them. */
  const leaves: number[] = conditions.map((condition) => (condition ? -1 : 1));
  const counts: number[] = near.map((others) => others.size);
  let changed: readonly number[] = [];
  const order: number[] = [];
  const later: (readonly number[])[] = sizes.map(() => []);
  const release = nodes ? storage?.work.reserve(2 * nodes * Int32Array.BYTES_PER_ELEMENT) : undefined;
  try {
    const pivot = preparePivots(leaves, counts);
    while (order.length < nodes) {
      const next: number = pivot(changed);
      const rest: readonly number[] = [...near[next]].sort((a, b) => a - b);
      const group: number = spare.push(leaves[next]) - 1;
      const joined: readonly number[] = [...beside[next]];
      for (const a of rest) {
        near[a].delete(next);
        for (const one of joined)
          if (beside[a].delete(one)) leaves[a] -= spare[one];
        beside[a].add(group);
        leaves[a] += spare[group];
        for (const b of rest) if (a !== b) near[a].add(b);
        counts[a] = near[a].size;
      }
      changed = rest;
      order.push(next);
      later[next] = rest;
    }
  } finally {
    release?.();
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
  storage?.bytes((2 * nodes + 1) * Int32Array.BYTES_PER_ELEMENT);
  const diagOffsets: Int32Array = new Int32Array(nodes);
  const laterStarts: Int32Array = new Int32Array(nodes + 1);
  let totalLater: number = 0;
  let totalSchur: number = 0;
  let maxBlock: number = 1;
  for (let node: number = 0; node < nodes; ++node) {
    const size: number = sizes[node]!;
    if (size * size > maxBlock) maxBlock = size * size;
    diagOffsets[node] = offsets.get(node * nodes + node) ?? 0;
    laterStarts[node] = totalLater;
    const count: number = later[node]!.length;
    totalLater += count;
    totalSchur += count * count;
  }
  laterStarts[nodes] = totalLater;
  storage?.bytes((3 * totalLater + totalSchur) * Int32Array.BYTES_PER_ELEMENT);
  const laterNodes: Int32Array = new Int32Array(totalLater);
  const laterSide: Int32Array = new Int32Array(totalLater);
  const laterTop: Int32Array = new Int32Array(totalLater);
  for (let node: number = 0; node < nodes; ++node) {
    const base: number = laterStarts[node]!;
    const rest: readonly number[] = later[node]!;
    for (let i: number = 0; i < rest.length; ++i) {
      const other: number = rest[i]!;
      laterNodes[base + i] = other;
      laterSide[base + i] = offsets.get(other * nodes + node)!;
      laterTop[base + i] = offsets.get(node * nodes + other)!;
    }
  }
  const schurDest: Int32Array = new Int32Array(totalSchur);
  let cursor: number = 0;
  for (let turn: number = 0; turn < order.length; ++turn) {
    const node: number = order[turn]!;
    const rest: readonly number[] = later[node]!;
    for (let r: number = 0; r < rest.length; ++r) {
      const rowBase: number = rest[r]! * nodes;
      for (let c: number = 0; c < rest.length; ++c)
        schurDest[cursor++] = offsets.get(rowBase + rest[c]!)!;
    }
  }
  return {
    sizes,
    starts,
    unknowns,
    order,
    later,
    offsets,
    numbers,
    work,
    diagOffsets,
    laterStarts,
    laterNodes,
    laterSide,
    laterTop,
    schurDest,
    maxBlock,
  };
}
