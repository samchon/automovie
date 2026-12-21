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
  let slotCapacity: number = 1024;
  let blocks: Float64Array = new Float64Array(9 * slotCapacity);
  let slotKeys: Float64Array = new Float64Array(slotCapacity);
  let slotStamp: Uint32Array = new Uint32Array(slotCapacity);
  let extraSlots: Int32Array = new Int32Array(slotCapacity);
  let hashCap: number = 2048;
  let hashMask: number = hashCap - 1;
  let hashOccupied: Uint8Array = new Uint8Array(hashCap);
  let hashKeys: Float64Array = new Float64Array(hashCap);
  let hashSlots: Int32Array = new Int32Array(hashCap);
  let pattern: Float64Array = new Float64Array(0);
  let patternLen: number = 0;
  let nextFreeSlot: number = 0;
  let touchedPatternCount: number = 0;
  let extraCount: number = 0;
  let generation: number = 1;
  let tableDirty: boolean = false;
  let keysScratch: Float64Array = new Float64Array(1024);
  let startsScratch: Int32Array = new Int32Array(1024);
  let bound: ReturnType<typeof bind> | undefined;

  function hashKey(key: number): number {
    const row: number = Math.floor(key / count);
    const column: number = key - row * count;
    return ((Math.imul(row, 73856093) ^ Math.imul(column, 19349663)) >>> 0) & hashMask;
  }

  function growSlots(minCap: number): void {
    let nextCap: number = slotCapacity;
    while (nextCap < minCap) nextCap *= 2;
    const nextBlocks: Float64Array = new Float64Array(9 * nextCap);
    nextBlocks.set(blocks);
    blocks = nextBlocks;
    const nextKeys: Float64Array = new Float64Array(nextCap);
    nextKeys.set(slotKeys);
    slotKeys = nextKeys;
    const nextStamp: Uint32Array = new Uint32Array(nextCap);
    nextStamp.set(slotStamp);
    slotStamp = nextStamp;
    const nextExtra: Int32Array = new Int32Array(nextCap);
    nextExtra.set(extraSlots);
    extraSlots = nextExtra;
    slotCapacity = nextCap;
  }

  function rehash(nextCap: number): void {
    hashCap = nextCap;
    hashMask = nextCap - 1;
    hashOccupied = new Uint8Array(nextCap);
    hashKeys = new Float64Array(nextCap);
    hashSlots = new Int32Array(nextCap);
    for (let s: number = 0; s < nextFreeSlot; ++s) {
      const key: number = slotKeys[s]!;
      let h: number = hashKey(key);
      while (hashOccupied[h] === 1) h = (h + 1) & hashMask;
      hashOccupied[h] = 1;
      hashKeys[h] = key;
      hashSlots[h] = s;
    }
  }

  function rebuildCanonical(): void {
    if (patternLen > slotCapacity) growSlots(patternLen);
    let minHash: number = 2048;
    while (minHash <= patternLen * 2) minHash *= 2;
    if (minHash !== hashCap) {
      hashCap = minHash;
      hashMask = minHash - 1;
      hashOccupied = new Uint8Array(minHash);
      hashKeys = new Float64Array(minHash);
      hashSlots = new Int32Array(minHash);
    } else {
      hashOccupied.fill(0);
    }
    for (let k: number = 0; k < patternLen; ++k) {
      const key: number = pattern[k]!;
      slotKeys[k] = key;
      let h: number = hashKey(key);
      while (hashOccupied[h] === 1) h = (h + 1) & hashMask;
      hashOccupied[h] = 1;
      hashKeys[h] = key;
      hashSlots[h] = k;
    }
    nextFreeSlot = patternLen;
    tableDirty = false;
  }

  function findSlot(key: number): number {
    let h: number = hashKey(key);
    while (hashOccupied[h] === 1) {
      if (hashKeys[h] === key) return hashSlots[h]!;
      h = (h + 1) & hashMask;
    }
    return -1;
  }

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
    const sourceFlat: Int32Array = new Int32Array(nnz);
    const next: Int32Array = ap.slice();
    visit((column, row, blockIndex, offset): void => {
      const at: number = next[column]!++;
      ai[at] = row;
      sourceBlock[at] = blockIndex;
      sourceOffset[at] = offset;
      sourceFlat[at] = 9 * blockIndex + offset;
    });
    return {
      order, ap, ai, sourceBlock, sourceOffset, sourceFlat,
      ax: new Float64Array(nnz), ldl: prepareSparseLdl(n, ap, ai),
    };
  }

  const x: Float64Array = new Float64Array(n);
  const b: Float64Array = new Float64Array(n);
  const freeLen: number = free.length;
  return {
    clear: (): void => {
      if (nextFreeSlot > 0) blocks.fill(0, 0, 9 * nextFreeSlot);
      if (generation === 0xffffffff) {
        slotStamp.fill(0);
        generation = 0;
      }
      ++generation;
      touchedPatternCount = 0;
      extraCount = 0;
      if (tableDirty || nextFreeSlot > patternLen) rebuildCanonical();
    },
    add: (row, column, values): void => {
      if (still[row] || still[column]) return;
      const key: number = row * count + column;
      let h: number = ((Math.imul(row, 73856093) ^ Math.imul(column, 19349663)) >>> 0) & hashMask;
      let slot: number = -1;
      while (hashOccupied[h] === 1) {
        if (hashKeys[h] === key) {
          slot = hashSlots[h]!;
          break;
        }
        h = (h + 1) & hashMask;
      }
      if (slot === -1) {
        if ((nextFreeSlot + 1) * 2 >= hashCap) {
          rehash(hashCap * 2);
          h = ((Math.imul(row, 73856093) ^ Math.imul(column, 19349663)) >>> 0) & hashMask;
          while (hashOccupied[h] === 1) h = (h + 1) & hashMask;
        }
        slot = nextFreeSlot++;
        if (slot >= slotCapacity) growSlots(slot + 1);
        hashOccupied[h] = 1;
        hashKeys[h] = key;
        hashSlots[h] = slot;
        slotKeys[slot] = key;
      }
      if (slotStamp[slot] !== generation) {
        slotStamp[slot] = generation;
        if (slot < patternLen) ++touchedPatternCount;
        else extraSlots[extraCount++] = slot;
      }
      const base: number = 9 * slot;
      blocks[base]! += values[0]!;
      blocks[base + 1]! += values[1]!;
      blocks[base + 2]! += values[2]!;
      blocks[base + 3]! += values[3]!;
      blocks[base + 4]! += values[4]!;
      blocks[base + 5]! += values[5]!;
      blocks[base + 6]! += values[6]!;
      blocks[base + 7]! += values[7]!;
      blocks[base + 8]! += values[8]!;
    },
    solve: (side): number | null => {
      if (
        bound !== undefined &&
        !tableDirty &&
        extraCount === 0 &&
        touchedPatternCount === patternLen
      ) {
        const { sourceFlat, ax } = bound;
        for (let at: number = 0; at < ax.length; ++at)
          ax[at] = blocks[sourceFlat[at]!]!;
      } else {
        const keyCount: number = touchedPatternCount + extraCount;
        if (keyCount > keysScratch.length) {
          keysScratch = new Float64Array(keyCount * 2);
          startsScratch = new Int32Array(keyCount * 2);
        }
        const keys: Float64Array = keysScratch.subarray(0, keyCount);
        let write: number = 0;
        for (let s: number = 0; s < patternLen; ++s)
          if (slotStamp[s] === generation) keys[write++] = slotKeys[s]!;
        for (let e: number = 0; e < extraCount; ++e)
          keys[write++] = slotKeys[extraSlots[e]!]!;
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
          patternLen = snapshot.length;
          tableDirty = true;
        }
        const { sourceBlock, sourceOffset, ax } = bound!;
        for (let k: number = 0; k < keyCount; ++k)
          startsScratch[k] = 9 * findSlot(keys[k]!);
        for (let at: number = 0; at < ax.length; ++at)
          ax[at] = blocks[startsScratch[sourceBlock[at]!]! + sourceOffset[at]!]!;
      }
      const { order, ap, ai, ax, ldl } = bound!;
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
