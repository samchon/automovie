import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";

const { findDisjointSet, joinDisjointSet } = AutoMovieGeometryDisjointSetOperations;

/**
 * Slide pieces round their part until what is sewn together lies nearest to each other.
 *
 * Solves the exact least-squares graph Laplacian per connected component with
 * zero mean per component, so pieces stay on the side on which they were placed
 * without iterative sweep bounds.
 *
 * @param pairs Two pieces with the way round from the first one's place to the second one's.
 * @returns Way by which each piece moves.
 */
export function slideGarmentStrips(
  count: number,
  pairs: readonly { a: number; b: number; gap: number }[],
): Float64Array {
  const moves: Float64Array = new Float64Array(count);
  if (count <= 1 || pairs.length === 0) return moves;

  const parent: number[] = Array.from({ length: count }, (_, i) => i);
  const pairCount: number = pairs.length;
  const edgeA: Int32Array = new Int32Array(pairCount);
  const edgeB: Int32Array = new Int32Array(pairCount);
  const edgeGap: Float64Array = new Float64Array(pairCount);
  let activeEdges: number = 0;
  for (let e: number = 0; e < pairCount; ++e) {
    const { a, b, gap }: { a: number; b: number; gap: number } = pairs[e]!;
    if (a === b) continue;
    joinDisjointSet(parent, a, b);
    edgeA[activeEdges] = a;
    edgeB[activeEdges] = b;
    edgeGap[activeEdges] = gap;
    ++activeEdges;
  }
  if (activeEdges === 0) return moves;

  // Group strips by connected component; each component solves independently.
  const localOf: Int32Array = new Int32Array(count);
  const compOf: Int32Array = new Int32Array(count);
  const rootToComp: Map<number, number> = new Map();
  const components: number[][] = [];
  for (let i: number = 0; i < count; ++i) {
    const root: number = findDisjointSet(parent, i);
    let c: number | undefined = rootToComp.get(root);
    if (c === undefined) {
      c = components.length;
      rootToComp.set(root, c);
      components.push([]);
    }
    compOf[i] = c;
    localOf[i] = components[c]!.length;
    components[c]!.push(i);
  }

  const compEdges: number[][] = Array.from({ length: components.length }, () => []);
  for (let e: number = 0; e < activeEdges; ++e) {
    compEdges[compOf[edgeA[e]!]!]!.push(e);
  }

  for (let c: number = 0; c < components.length; ++c) {
    const members: readonly number[] = components[c]!;
    const k: number = members.length;
    if (k <= 1) continue;
    const edges: readonly number[] = compEdges[c]!;
    if (k === 2) {
      // Closed form for two strips: m_0 - m_1 = avgGap, m_0 + m_1 = 0.
      let gapSum: number = 0;
      for (let i: number = 0; i < edges.length; ++i) {
        const e: number = edges[i]!;
        gapSum += localOf[edgeA[e]!] === 0 ? edgeGap[e]! : -edgeGap[e]!;
      }
      const half: number = gapSum / (2 * edges.length);
      moves[members[0]!] = half;
      moves[members[1]!] = -half;
      continue;
    }

    // Anchor local vertex 0 at 0; the remaining (k - 1) x (k - 1) Laplacian is SPD.
    const m: number = k - 1;
    const mat: Float64Array = new Float64Array(m * m);
    const rhs: Float64Array = new Float64Array(m);
    for (let i: number = 0; i < edges.length; ++i) {
      const e: number = edges[i]!;
      const u: number = localOf[edgeA[e]!]!;
      const v: number = localOf[edgeB[e]!]!;
      const g: number = edgeGap[e]!;
      if (u > 0) {
        mat[(u - 1) * m + (u - 1)]! += 1;
        rhs[u - 1]! += g;
      }
      if (v > 0) {
        mat[(v - 1) * m + (v - 1)]! += 1;
        rhs[v - 1]! -= g;
      }
      if (u > 0 && v > 0) {
        mat[(u - 1) * m + (v - 1)]! -= 1;
        mat[(v - 1) * m + (u - 1)]! -= 1;
      }
    }

    // In-place Cholesky L * L^T = mat.
    for (let i: number = 0; i < m; ++i) {
      const rowI: number = i * m;
      for (let j: number = 0; j < i; ++j) {
        const rowJ: number = j * m;
        let sum: number = mat[rowI + j]!;
        for (let p: number = 0; p < j; ++p)
          sum -= mat[rowI + p]! * mat[rowJ + p]!;
        mat[rowI + j] = sum / mat[rowJ + j]!;
      }
      let diag: number = mat[rowI + i]!;
      for (let p: number = 0; p < i; ++p)
        diag -= mat[rowI + p]! * mat[rowI + p]!;
      mat[rowI + i] = Math.sqrt(diag);
    }

    // Forward substitution L y = rhs.
    for (let i: number = 0; i < m; ++i) {
      const rowI: number = i * m;
      let sum: number = rhs[i]!;
      for (let p: number = 0; p < i; ++p) sum -= mat[rowI + p]! * rhs[p]!;
      rhs[i] = sum / mat[rowI + i]!;
    }
    // Back substitution L^T x = y.
    for (let i: number = m - 1; i >= 0; --i) {
      let sum: number = rhs[i]!;
      for (let p: number = i + 1; p < m; ++p) sum -= mat[p * m + i]! * rhs[p]!;
      rhs[i] = sum / mat[i * m + i]!;
    }

    let mean: number = 0;
    for (let i: number = 0; i < m; ++i) mean += rhs[i]!;
    mean /= k;
    moves[members[0]!] = -mean;
    for (let i: number = 0; i < m; ++i) moves[members[i + 1]!] = rhs[i]! - mean;
  }
  return moves;
}
