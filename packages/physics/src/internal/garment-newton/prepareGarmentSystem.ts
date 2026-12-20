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
  let bound: ReturnType<typeof bind> | undefined;

  /** Order the particles and place each block's entries in the upper triangle. */
  function bind(keys: Float64Array) {
    const edges: IQuadraticEdge[] = [];
    for (const key of keys) {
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
    for (const [i, v] of order.entries()) rank[v] = i;
    const ap: Int32Array = new Int32Array(n + 1);
    const visit = (emit: (column: number, row: number, source: number) => void): void => {
      for (const [k, key] of keys.entries()) {
        const row: number = Math.floor(key / count);
        const i: number = 3 * rank[places[row]!]!;
        const j: number = 3 * rank[places[key - row * count]!]!;
        for (let a: number = 0; a < 3; ++a)
          for (let b: number = 0; b < (i === j ? a + 1 : 3); ++b)
            emit(Math.max(i + a, j + b), Math.min(i + a, j + b), 9 * k + 3 * a + b);
      }
    };
    visit((column): void => { ++ap[column + 1]!; });
    for (let i: number = 0; i < n; ++i) ap[i + 1]! += ap[i]!;
    const ai: Int32Array = new Int32Array(ap[n]!);
    const sources: Int32Array = new Int32Array(ap[n]!);
    const next: Int32Array = ap.slice();
    visit((column, row, source): void => {
      const at: number = next[column]!++;
      ai[at] = row;
      sources[at] = source;
    });
    return { order, ap, ai, sources, ax: new Float64Array(ai.length), ldl: prepareSparseLdl(n, ap, ai) };
  }

  const x: Float64Array = new Float64Array(n);
  const b: Float64Array = new Float64Array(n);
  return {
    clear: (): void => {
      blocks.fill(0);
      slots.clear();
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
      for (let i: number = 0; i < 9; ++i) blocks[9 * slot + i]! += values[i]!;
    },
    solve: (side): number | null => {
      const keys: Float64Array = Float64Array.from(slots.keys()).sort();
      if (!bound || keys.length !== pattern.length || keys.some((key, i) => key !== pattern[i])) {
        bound = bind(keys);
        pattern = keys;
      }
      const { order, ap, ai, sources, ax, ldl } = bound;
      const starts: Int32Array = new Int32Array(keys.length);
      for (const [k, key] of keys.entries()) starts[k] = 9 * slots.get(key)!;
      for (let at: number = 0; at < ax.length; ++at) {
        const source: number = sources[at]!;
        ax[at] = blocks[starts[Math.floor(source / 9)]! + source % 9]!;
      }
      if (!ldl.factor(ax)) return null;
      for (const [i, v] of order.entries())
        for (let k: number = 0; k < 3; ++k) b[3 * i + k] = side[3 * free[v]! + k]!;
      x.set(b);
      ldl.solve(x);
      let norm: number = 0;
      for (let i: number = 0; i < n; ++i) norm += b[i]! ** 2;
      for (let j: number = 0; j < n; ++j)
        for (let at: number = ap[j]!; at < ap[j + 1]!; ++at) {
          const i: number = ai[at]!;
          b[i]! -= ax[at]! * x[j]!;
          if (i !== j) b[j]! -= ax[at]! * x[i]!;
        }
      let rest: number = 0;
      for (let i: number = 0; i < n; ++i) rest += b[i]! ** 2;
      for (const [i, v] of order.entries())
        for (let k: number = 0; k < 3; ++k) side[3 * free[v]! + k] = x[3 * i + k]!;
      return norm > 0 ? Math.sqrt(rest / norm) : 0;
    },
  };
}
