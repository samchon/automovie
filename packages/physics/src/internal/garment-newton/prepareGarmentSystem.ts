import { AutoMovieGeometryMath } from "@automovie/geometry";
import { prepareSparseLdl } from "./prepareSparseLdl";

type IQuadraticEdge = NonNullable<Parameters<typeof AutoMovieGeometryMath.orderQuadraticMatrix>[0]["edges"]>[number];
const orderKktPattern = AutoMovieGeometryMath.orderQuadraticMatrix;

/**
 * Accumulate symmetric 3 by 3 particle blocks and solve for the free
 * particles.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Library/Math/CSR_MATRIX.h`,
 * `Construct_From_Triplet` and `Project_DBC`, with `Solve_Direct` of
 * `Library/Math/DIRECT_SOLVER.h`, which refuses a matrix that is not
 * positive definite. QDLDL replaces its CHOLMOD factor. The elimination
 * order depends only on the set of blocks, so a solve that repeats the
 * last set reuses it.
 *
 * @param still Marks each particle that stands still with 1.
 */
export function prepareGarmentSystem(still: Uint8Array): {
  clear: () => void;
  /** Add a block on or below the diagonal. Blocks of still particles are ignored. */
  add: (row: number, column: number, values: Float64Array) => void;
  /**
   * Solve for the right side in place. Return the residual's norm relative
   * to the right side, or null when the matrix is not positive definite.
   */
  solve: (side: Float64Array) => number | null;
} {
  const count: number = still.length;
  const free: number[] = [];
  const places: Int32Array = new Int32Array(count);
  for (let i: number = 0; i < count; ++i)
    if (!still[i]) places[i] = free.push(i) - 1;
  const n: number = 3 * free.length;
  const slots: Map<number, number> = new Map();
  let blocks: Float64Array = new Float64Array(9 * 1024);
  let pattern: Float64Array = new Float64Array(0);
  let keysScratch: Float64Array = new Float64Array(1024);
  let startsScratch: Int32Array = new Int32Array(1024);
  let bound: ReturnType<typeof bind> | undefined;

  /** Order the particles and place each block's entries in the upper triangle. */
  function bind(keys: Float64Array) {
    const edges: IQuadraticEdge[] = [];
    for (let k: number = 0; k < keys.length; ++k) {
      const key: number = keys[k]!;
      const row: number = Math.floor(key / count);
      const column: number = key - row * count;
      if (row !== column) edges.push({ row: places[row]!, column: places[column]!, value: 0 });
    }
    const none: Float64Array = new Float64Array(0);
    const order: Int32Array = orderKktPattern({
      n: free.length, m: 0, equalities: 0, p: none, q: none, b: none, edges,
      columns: new Int32Array(free.length + 1), rows: new Int32Array(0), values: none,
      originalRows: new Int32Array(0), signs: none, d: none, e: none, c: 1, normq: 0, normb: 0,
    });
    const rank: Int32Array = new Int32Array(free.length);
    for (let i: number = 0; i < order.length; ++i) rank[order[i]!] = i;
    const ap: Int32Array = new Int32Array(n + 1);
    const visit = (emit: (column: number, row: number, blockIndex: number, offset: number) => void): void => {
      for (let k: number = 0; k < keys.length; ++k) {
        const key: number = keys[k]!;
        const row: number = Math.floor(key / count);
        const i: number = 3 * rank[places[row]!]!;
        const j: number = 3 * rank[places[key - row * count]!]!;
        for (let a: number = 0; a < 3; ++a)
          for (let b: number = 0; b < (i === j ? a + 1 : 3); ++b)
            emit(Math.max(i + a, j + b), Math.min(i + a, j + b), k, 3 * a + b);
      }
    };
    visit((column): void => { ++ap[column + 1]!; });
    for (let i: number = 0; i < n; ++i) ap[i + 1]! += ap[i]!;
    const nnz: number = ap[n]!;
    const ai: Int32Array = new Int32Array(nnz);
    const sourceBlock: Int32Array = new Int32Array(nnz);
    const sourceOffset: Int32Array = new Int32Array(nnz);
    const next: Int32Array = ap.slice();
    visit((column, row, blockIndex, offset): void => {
      const at: number = next[column]!++;
      ai[at] = row;
      sourceBlock[at] = blockIndex;
      sourceOffset[at] = offset;
    });
    return {
      order, ap, ai, sourceBlock, sourceOffset,
      ax: new Float64Array(nnz), ldl: prepareSparseLdl(n, ap, ai),
    };
  }

  const x: Float64Array = new Float64Array(n);
  const b: Float64Array = new Float64Array(n);
  const freeLen: number = free.length;
  return {
    clear: (): void => {
      if (slots.size > 0) {
        blocks.fill(0, 0, 9 * slots.size);
        slots.clear();
      }
    },
    add: (row, column, values): void => {
      if (still[row] || still[column]) return;
      const key: number = row * count + column;
      let slot: number | undefined = slots.get(key);
      if (slot === undefined) {
        slot = slots.size;
        slots.set(key, slot);
        if (9 * slots.size > blocks.length) {
          const wider: Float64Array = new Float64Array(2 * blocks.length);
          wider.set(blocks);
          blocks = wider;
        }
      }
      const base: number = 9 * slot;
      for (let i: number = 0; i < 9; ++i) blocks[base + i]! += values[i]!;
    },
    solve: (side): number | null => {
      const keyCount: number = slots.size;
      if (keyCount > keysScratch.length) {
        keysScratch = new Float64Array(keyCount * 2);
        startsScratch = new Int32Array(keyCount * 2);
      }
      const keys: Float64Array = keysScratch.subarray(0, keyCount);
      let write: number = 0;
      for (const key of slots.keys()) keys[write++] = key;
      keys.sort();
      let samePattern: boolean = bound !== undefined && keyCount === pattern.length;
      if (samePattern) {
        for (let i: number = 0; i < keyCount; ++i) {
          if (keys[i] !== pattern[i]) {
            samePattern = false;
            break;
          }
        }
      }
      if (!samePattern) {
        const snapshot: Float64Array = keys.slice();
        bound = bind(snapshot);
        pattern = snapshot;
      }
      const { order, ap, ai, sourceBlock, sourceOffset, ax, ldl } = bound!;
      for (let k: number = 0; k < keyCount; ++k) startsScratch[k] = 9 * slots.get(keys[k]!)!;
      for (let at: number = 0; at < ax.length; ++at)
        ax[at] = blocks[startsScratch[sourceBlock[at]!]! + sourceOffset[at]!]!;
      if (!ldl.factor(ax)) return null;
      for (let i: number = 0; i < freeLen; ++i) {
        const src: number = 3 * free[order[i]!]!;
        const dst: number = 3 * i;
        b[dst] = side[src]!;
        b[dst + 1] = side[src + 1]!;
        b[dst + 2] = side[src + 2]!;
      }
      x.set(b);
      ldl.solve(x);
      let norm: number = 0;
      for (let i: number = 0; i < n; ++i) norm += b[i]! * b[i]!;
      for (let j: number = 0; j < n; ++j) {
        const xj: number = x[j]!;
        const end: number = ap[j + 1]!;
        for (let at: number = ap[j]!; at < end; ++at) {
          const i: number = ai[at]!;
          const aij: number = ax[at]!;
          b[i]! -= aij * xj;
          if (i !== j) b[j]! -= aij * x[i]!;
        }
      }
      let rest: number = 0;
      for (let i: number = 0; i < n; ++i) rest += b[i]! * b[i]!;
      for (let i: number = 0; i < freeLen; ++i) {
        const dst: number = 3 * free[order[i]!]!;
        const src: number = 3 * i;
        side[dst] = x[src]!;
        side[dst + 1] = x[src + 1]!;
        side[dst + 2] = x[src + 2]!;
      }
      return norm > 0 ? Math.sqrt(rest / norm) : 0;
    },
  };
}
