import { AutoMovieGeometryMath } from "@automovie/geometry";

import { prepareBlockSparseLdl } from "./prepareBlockSparseLdl";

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
  /** Write the diagonal block of each free particle as it stands now. Every one has to exist. */
  readDiagonal: (blocks: Float64Array) => void;
  /**
   * Solve for the right side in place. Return the residual's norm relative
   * to the right side, or null when the matrix is not positive definite.
   */
  solve: (side: Float64Array) => number | null;
  /**
   * Solve for the right side in place using the last positive definite factor
   * without re-assembling or re-factoring the matrix. Return false when no
   * valid factor is cached.
   */
  reuseSolve: (side: Float64Array) => boolean;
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
  const diagSlots: Int32Array = new Int32Array(count).fill(-1);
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
  let factored: boolean = false;

  function hashKey(key: number): number {
    const row: number = Math.floor(key / count);
    const column: number = key - row * count;
    return ((Math.imul(row, 73856093) ^
      Math.imul(column, 19349663)) >>>
      0) &
      hashMask;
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
    diagSlots.fill(-1);
    for (let k: number = 0; k < patternLen; ++k) {
      const key: number = pattern[k]!;
      slotKeys[k] = key;
      const row: number = Math.floor(key / count);
      if (key - row * count === row) diagSlots[row] = k;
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
      if (row !== column)
        edges.push({ row: places[row]!, column: places[column]!, value: 0 });
    }
    const none: Float64Array = new Float64Array(0);
    const order: Int32Array = orderKktPattern({
      n: free.length,
      m: 0,
      equalities: 0,
      p: none,
      q: none,
      b: none,
      edges,
      columns: new Int32Array(free.length + 1),
      rows: new Int32Array(0),
      values: none,
      originalRows: new Int32Array(0),
      signs: none,
      d: none,
      e: none,
      c: 1,
      normq: 0,
      normb: 0,
    });
    const rank: Int32Array = new Int32Array(free.length);
    for (let i: number = 0; i < order.length; ++i) rank[order[i]!] = i;
    const m: number = free.length;
    const bp: Int32Array = new Int32Array(m + 1);
    for (let k: number = 0; k < keys.length; ++k) {
      const key: number = keys[k]!;
      const row: number = Math.floor(key / count);
      const rI: number = rank[places[row]!]!;
      const rJ: number = rank[places[key - row * count]!]!;
      const colB: number = rI > rJ ? rI : rJ;
      ++bp[colB + 1]!;
    }
    for (let i: number = 0; i < m; ++i) bp[i + 1]! += bp[i]!;
    const nnzB: number = bp[m]!;
    const bi: Int32Array = new Int32Array(nnzB);
    const sourceBlock: Int32Array = new Int32Array(nnzB);
    // 0: copy as-is, 1: transpose, 2: symmetric diagonal block (mirror lower to upper)
    const sourceMode: Uint8Array = new Uint8Array(nnzB);
    const next: Int32Array = bp.slice();
    for (let k: number = 0; k < keys.length; ++k) {
      const key: number = keys[k]!;
      const row: number = Math.floor(key / count);
      const rI: number = rank[places[row]!]!;
      const rJ: number = rank[places[key - row * count]!]!;
      const colB: number = rI > rJ ? rI : rJ;
      const rowB: number = rI > rJ ? rJ : rI;
      const at: number = next[colB]!++;
      bi[at] = rowB;
      sourceBlock[at] = k;
      sourceMode[at] = rI === rJ ? 2 : rI > rJ ? 1 : 0;
    }
    return {
      order,
      bp,
      bi,
      sourceBlock,
      sourceMode,
      bx: new Float64Array(9 * nnzB),
      ldl: prepareBlockSparseLdl(m, bp, bi),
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
      let slot: number = row === column ? diagSlots[row]! : -1;
      if (slot === -1) {
        const key: number = row * count + column;
        let h: number = ((Math.imul(row, 73856093) ^ Math.imul(column, 19349663)) >>> 0) & hashMask;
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
        if (row === column) diagSlots[row] = slot;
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
    readDiagonal: (target): void => {
      for (let v: number = 0; v < count; ++v) {
        const from: number = 9 * diagSlots[v]!;
        if (!still[v])
          for (let i: number = 0; i < 9; ++i)
          target[9 * v + i] = blocks[from + i]!;
      }
    },
    solve: (side): number | null => {
      // Retain the current superset sparsity pattern whenever every active
      // block is already present in `pattern` (untouched entries hold exact
      // zeros from `clear()`), avoiding repeated symbolic re-ordering when
      // transient self-contact pairs flicker off and back on. Prune only if
      // the superset has grown far beyond the active set.
      const shouldPrune: boolean = patternLen > 2 * touchedPatternCount + 256;
      if (
        bound !== undefined &&
        !tableDirty &&
        extraCount === 0 &&
        !shouldPrune
      ) {
        const { sourceBlock, sourceMode, bx } = bound;
        const nnzB: number = sourceBlock.length;
        for (let at: number = 0; at < nnzB; ++at) {
          const src: number = 9 * sourceBlock[at]!;
          const dst: number = 9 * at;
          const mode: number = sourceMode[at]!;
          if (mode === 0) {
            bx[dst] = blocks[src]!;
            bx[dst + 1] = blocks[src + 1]!;
            bx[dst + 2] = blocks[src + 2]!;
            bx[dst + 3] = blocks[src + 3]!;
            bx[dst + 4] = blocks[src + 4]!;
            bx[dst + 5] = blocks[src + 5]!;
            bx[dst + 6] = blocks[src + 6]!;
            bx[dst + 7] = blocks[src + 7]!;
            bx[dst + 8] = blocks[src + 8]!;
          } else if (mode === 1) {
            bx[dst] = blocks[src]!;
            bx[dst + 1] = blocks[src + 3]!;
            bx[dst + 2] = blocks[src + 6]!;
            bx[dst + 3] = blocks[src + 1]!;
            bx[dst + 4] = blocks[src + 4]!;
            bx[dst + 5] = blocks[src + 7]!;
            bx[dst + 6] = blocks[src + 2]!;
            bx[dst + 7] = blocks[src + 5]!;
            bx[dst + 8] = blocks[src + 8]!;
          } else {
            const b10: number = blocks[src + 3]!;
            const b20: number = blocks[src + 6]!;
            const b21: number = blocks[src + 7]!;
            bx[dst] = blocks[src]!;
            bx[dst + 1] = b10;
            bx[dst + 2] = b20;
            bx[dst + 3] = b10;
            bx[dst + 4] = blocks[src + 4]!;
            bx[dst + 5] = b21;
            bx[dst + 6] = b20;
            bx[dst + 7] = b21;
            bx[dst + 8] = blocks[src + 8]!;
          }
        }
      } else {
        const keepSuperset: boolean =
          bound !== undefined &&
          !tableDirty &&
          extraCount > 0 &&
          patternLen <= 2 * (touchedPatternCount + extraCount) + 256;
        const keyCount: number = (keepSuperset ? patternLen : touchedPatternCount) + extraCount;
        if (keyCount > keysScratch.length) {
          keysScratch = new Float64Array(keyCount * 2);
          startsScratch = new Int32Array(keyCount * 2);
        }
        const keys: Float64Array = keysScratch.subarray(0, keyCount);
        let write: number = 0;
        if (keepSuperset) {
          for (let s: number = 0; s < patternLen; ++s)
            keys[write++] = slotKeys[s]!;
        } else {
          for (let s: number = 0; s < patternLen; ++s)
            if (slotStamp[s] === generation) keys[write++] = slotKeys[s]!;
        }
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
        const { sourceBlock, sourceMode, bx } = bound!;
        for (let k: number = 0; k < keyCount; ++k)
          startsScratch[k] = 9 * findSlot(keys[k]!);
        const nnzB: number = sourceBlock.length;
        for (let at: number = 0; at < nnzB; ++at) {
          const src: number = startsScratch[sourceBlock[at]!]!;
          const dst: number = 9 * at;
          const mode: number = sourceMode[at]!;
          if (mode === 0) {
            bx[dst] = blocks[src]!;
            bx[dst + 1] = blocks[src + 1]!;
            bx[dst + 2] = blocks[src + 2]!;
            bx[dst + 3] = blocks[src + 3]!;
            bx[dst + 4] = blocks[src + 4]!;
            bx[dst + 5] = blocks[src + 5]!;
            bx[dst + 6] = blocks[src + 6]!;
            bx[dst + 7] = blocks[src + 7]!;
            bx[dst + 8] = blocks[src + 8]!;
          } else if (mode === 1) {
            bx[dst] = blocks[src]!;
            bx[dst + 1] = blocks[src + 3]!;
            bx[dst + 2] = blocks[src + 6]!;
            bx[dst + 3] = blocks[src + 1]!;
            bx[dst + 4] = blocks[src + 4]!;
            bx[dst + 5] = blocks[src + 7]!;
            bx[dst + 6] = blocks[src + 2]!;
            bx[dst + 7] = blocks[src + 5]!;
            bx[dst + 8] = blocks[src + 8]!;
          } else {
            const b10: number = blocks[src + 3]!;
            const b20: number = blocks[src + 6]!;
            const b21: number = blocks[src + 7]!;
            bx[dst] = blocks[src]!;
            bx[dst + 1] = b10;
            bx[dst + 2] = b20;
            bx[dst + 3] = b10;
            bx[dst + 4] = blocks[src + 4]!;
            bx[dst + 5] = b21;
            bx[dst + 6] = b20;
            bx[dst + 7] = b21;
            bx[dst + 8] = blocks[src + 8]!;
          }
        }
      }
      const { order, bp, bi, bx, ldl } = bound!;
      if (!ldl.factor(bx)) {
        factored = false;
        return null;
      }
      factored = true;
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
      for (let j: number = 0; j < freeLen; ++j) {
        const j3: number = 3 * j;
        const xj0: number = x[j3]!;
        const xj1: number = x[j3 + 1]!;
        const xj2: number = x[j3 + 2]!;
        const end: number = bp[j + 1]!;
        for (let at: number = bp[j]!; at < end; ++at) {
          const i: number = bi[at]!;
          const i3: number = 3 * i;
          const a9: number = 9 * at;
          const a00: number = bx[a9]!;
          const a01: number = bx[a9 + 1]!;
          const a02: number = bx[a9 + 2]!;
          const a10: number = bx[a9 + 3]!;
          const a11: number = bx[a9 + 4]!;
          const a12: number = bx[a9 + 5]!;
          const a20: number = bx[a9 + 6]!;
          const a21: number = bx[a9 + 7]!;
          const a22: number = bx[a9 + 8]!;
          b[i3]! -= a00 * xj0 + a01 * xj1 + a02 * xj2;
          b[i3 + 1]! -= a10 * xj0 + a11 * xj1 + a12 * xj2;
          b[i3 + 2]! -= a20 * xj0 + a21 * xj1 + a22 * xj2;
          if (i !== j) {
            const xi0: number = x[i3]!;
            const xi1: number = x[i3 + 1]!;
            const xi2: number = x[i3 + 2]!;
            b[j3]! -= a00 * xi0 + a10 * xi1 + a20 * xi2;
            b[j3 + 1]! -= a01 * xi0 + a11 * xi1 + a21 * xi2;
            b[j3 + 2]! -= a02 * xi0 + a12 * xi1 + a22 * xi2;
          }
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
    reuseSolve: (side): boolean => {
      if (!factored || bound === undefined) return false;
      const { order, ldl } = bound;
      for (let i: number = 0; i < freeLen; ++i) {
        const src: number = 3 * free[order[i]!]!;
        const dst: number = 3 * i;
        x[dst] = side[src]!;
        x[dst + 1] = side[src + 1]!;
        x[dst + 2] = side[src + 2]!;
      }
      ldl.solve(x);
      for (let i: number = 0; i < freeLen; ++i) {
        const dst: number = 3 * free[order[i]!]!;
        const src: number = 3 * i;
        side[dst] = x[src]!;
        side[dst + 1] = x[src + 1]!;
        side[dst + 2] = x[src + 2]!;
      }
      return true;
    },
  };
}
