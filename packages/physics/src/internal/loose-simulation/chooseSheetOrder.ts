import { orderSheet } from "./orderSheet";

/**
 * Choose the lower-fill Cholesky elimination order for a sheet stiffness graph.
 *
 * Compares minimum-degree ordering ({@link orderSheet}) against Reverse
 * Cuthill-McKee from a George-Liu pseudo-peripheral vertex using the exact
 * symbolic block-Cholesky operation count, returning whichever permutation
 * requires fewer block multiplications. Narrow sleeves and strips achieve
 * band-limited fill under RCM while wide sheets retain minimum-degree order.
 *
 * @param rows Where the slots of each place begin.
 * @param columns Three times the other place of each slot (upper-triangular or full symmetric CSR).
 * @returns Permutation mapping elimination turn to node index.
 * @reference A. George and J. W. H. Liu, Computer Solution of Large Sparse
 *   Positive Definite Systems, Prentice-Hall, 1981: pseudo-peripheral vertex
 *   search and Reverse Cuthill-McKee ordering.
 * @reference T. A. Davis, Algorithm 849: a concise sparse Cholesky factorization
 *   package, ACM Trans. Mathematical Software 31, 2005: elimination-tree
 *   symbolic column counts.
 */
export function chooseSheetOrder(
  rows: Int32Array,
  columns: Int32Array,
): Int32Array {
  const count: number = rows.length - 1;
  const minimumDegree: Int32Array = orderSheet(rows, columns);
  if (count <= 2) return minimumDegree;
  const graph: IUndirectedGraph = buildUndirectedGraph(count, rows, columns);
  const rcm: Int32Array = orderReverseCuthillMcKee(graph);
  const mdWork: number = countCholeskyWork(graph, minimumDegree);
  const rcmWork: number = countCholeskyWork(graph, rcm);
  return rcmWork < mdWork ? rcm : minimumDegree;
}

interface IUndirectedGraph {
  readonly count: number;
  readonly starts: Int32Array;
  readonly neighbors: Int32Array;
  readonly degrees: Int32Array;
}

/** Build a flat undirected CSR adjacency list from upper-triangular or full symmetric CSR. */
function buildUndirectedGraph(
  count: number,
  rows: Int32Array,
  columns: Int32Array,
): IUndirectedGraph {
  const degrees: Int32Array = new Int32Array(count);
  for (let node: number = 0; node < count; ++node) {
    for (let slot: number = rows[node]!; slot < rows[node + 1]!; ++slot) {
      const other: number = columns[slot]! / 3;
      if (other <= node) continue;
      ++degrees[node]!;
      ++degrees[other]!;
    }
  }
  const starts: Int32Array = new Int32Array(count + 1);
  for (let node: number = 0; node < count; ++node)
    starts[node + 1] = starts[node]! + degrees[node]!;
  const neighbors: Int32Array = new Int32Array(starts[count]!);
  const cursor: Int32Array = starts.slice(0, count);
  for (let node: number = 0; node < count; ++node) {
    for (let slot: number = rows[node]!; slot < rows[node + 1]!; ++slot) {
      const other: number = columns[slot]! / 3;
      if (other <= node) continue;
      neighbors[cursor[node]!] = other;
      ++cursor[node]!;
      neighbors[cursor[other]!] = node;
      ++cursor[other]!;
    }
  }
  return { count, starts, neighbors, degrees };
}

/** Compute a Reverse Cuthill-McKee ordering component by component from pseudo-peripheral roots. */
function orderReverseCuthillMcKee(
  { count, starts, neighbors, degrees }: IUndirectedGraph,
): Int32Array {
  const order: Int32Array = new Int32Array(count);
  const visited: Uint8Array = new Uint8Array(count);
  const seen: Int32Array = new Int32Array(count);
  const queue: Int32Array = new Int32Array(count);
  const pending: number[] = [];
  let stamp: number = 0;
  let out: number = 0;

  for (let seed: number = 0; seed < count; ++seed) {
    if (visited[seed] !== 0) continue;
    // George-Liu pseudo-peripheral search within the component containing seed.
    let root: number = seed;
    let bestDepth: number = -1;
    for (;;) {
      ++stamp;
      let head: number = 0;
      let tail: number = 0;
      let depth: number = 0;
      let levelStart: number = 0;
      let levelEnd: number = 1;
      queue[tail++] = root;
      seen[root] = stamp;
      while (head < tail) {
        levelStart = head;
        levelEnd = tail;
        ++depth;
        while (head < levelEnd) {
          const u: number = queue[head++]!;
          for (let p: number = starts[u]!; p < starts[u + 1]!; ++p) {
            const v: number = neighbors[p]!;
            if (seen[v] === stamp) continue;
            seen[v] = stamp;
            queue[tail++] = v;
          }
        }
      }
      if (depth <= bestDepth) break;
      bestDepth = depth;
      let candidate: number = queue[levelStart]!;
      let minDeg: number = degrees[candidate]!;
      for (let i: number = levelStart + 1; i < levelEnd; ++i) {
        const v: number = queue[i]!;
        const deg: number = degrees[v]!;
        if (deg < minDeg || (deg === minDeg && v < candidate)) {
          candidate = v;
          minDeg = deg;
        }
      }
      root = candidate;
    }

    // Cuthill-McKee BFS from the pseudo-peripheral root, sorting each frontier by increasing degree.
    let head: number = 0;
    let tail: number = 0;
    queue[tail++] = root;
    visited[root] = 1;
    while (head < tail) {
      const u: number = queue[head++]!;
      pending.length = 0;
      for (let p: number = starts[u]!; p < starts[u + 1]!; ++p) {
        const v: number = neighbors[p]!;
        if (visited[v] !== 0) continue;
        visited[v] = 1;
        pending.push(v);
      }
      if (pending.length > 1)
        pending.sort((a: number, b: number): number => degrees[a]! - degrees[b]! || a - b);
      for (let i: number = 0; i < pending.length; ++i) queue[tail++] = pending[i]!;
    }
    // Reverse the component order to obtain Reverse Cuthill-McKee.
    for (let i: number = tail - 1; i >= 0; --i) order[out++] = queue[i]!;
  }
  return order;
}

/** Count exact block-Cholesky factorization products for a candidate elimination order. */
function countCholeskyWork(
  { count, starts, neighbors }: IUndirectedGraph,
  order: Int32Array,
): number {
  const turns: Int32Array = new Int32Array(count);
  for (let turn: number = 0; turn < count; ++turn) turns[order[turn]!] = turn;
  const parents: Int32Array = new Int32Array(count).fill(-1);
  const marks: Int32Array = new Int32Array(count).fill(-1);
  const colLengths: Int32Array = new Int32Array(count);
  for (let turn: number = 0; turn < count; ++turn) {
    const node: number = order[turn]!;
    marks[turn] = turn;
    for (let p: number = starts[node]!; p < starts[node + 1]!; ++p) {
      const from: number = turns[neighbors[p]!]!;
      if (from >= turn) continue;
      for (let at: number = from; marks[at] !== turn; at = parents[at]!) {
        if (parents[at] === -1) parents[at] = turn;
        ++colLengths[at]!;
        marks[at] = turn;
      }
    }
  }
  let total: number = 0;
  for (let turn: number = 0; turn < count; ++turn) {
    const len: number = colLengths[turn]!;
    total += (len * (len + 1)) / 2;
  }
  return total;
}
