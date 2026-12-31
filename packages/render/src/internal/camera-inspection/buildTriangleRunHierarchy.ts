/**
 * Bound the triangle runs by a binary hierarchy that keeps their order: each node
 * covers a range of runs, and its halves cover the first and the second part of
 * that range.
 *
 * The nodes are stored before their descendants, six numbers each. A node over the
 * runs from `from` to `to` has its first half next to it, and its second half
 * `2 * (mid - from)` places after it, where `mid` is `(from + to) >>> 1`. A node
 * over one run has that run's own box. A coordinate that is not a number stays in
 * every node above it, so that no run of unknown extent is left out.
 */
export function buildTriangleRunHierarchy(runs: Float64Array): Float64Array {
  const count: number = runs.length / 6;
  const tree: Float64Array = new Float64Array(6 * (2 * count - 1));
  function build(node: number, from: number, to: number): void {
    const at: number = 6 * node;
    if (to - from === 1) {
      for (let k: number = 0; k < 6; ++k) tree[at + k] = runs[6 * from + k]!;
      return;
    }
    const mid: number = (from + to) >>> 1;
    const first: number = node + 1;
    const second: number = node + 2 * (mid - from);
    build(first, from, mid);
    build(second, mid, to);
    for (let k: number = 0; k < 6; ++k) {
      const a: number = tree[6 * first + k]!;
      const b: number = tree[6 * second + k]!;
      tree[at + k] = k < 3 ? Math.min(a, b) : Math.max(a, b);
    }
  }
  build(0, 0, count);
  return tree;
}
