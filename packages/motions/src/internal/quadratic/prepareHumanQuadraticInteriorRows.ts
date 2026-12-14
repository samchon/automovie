import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";

/**
 * Add A-transpose D A to the upper band in constraint order.
 *
 * MuJoCo da8449a12f4ced1b41fbb8418b863ef437037957, engine_util_sparse.c,
 * mju_superSparse and mju_sqrMatTDSparseNumeric (Apache-2.0), share indices
 * across rows with equal sparsity. Here four consecutive input rows share
 * one upper-band traversal. Each cell receives its four terms in the same
 * order as four scalar updates. Repeated columns require the scalar order.
 */
export function prepareHumanQuadraticInteriorRows(
  s: IHumanQuadraticBandScaled,
  live: Int32Array,
): (system: Float64Array[], stiff: Float64Array) => void {
  const { start, cols, vals, singleton, ordered, factorOrder }: IHumanQuadraticBandScaled = s;
  const liveLen: number = live.length;
  // Compact per-row dispatch tables avoid allocating one closure per live row:
  // kind 0 = singleton, 1 = strictly increasing ordered (no duplicates),
  // 2 = nondecreasing ordered (may have duplicates), 3 = factorOrder,
  // 4 = unsorted fallback.
  const kind: Uint8Array = new Uint8Array(liveLen);
  const stride: Int32Array = new Int32Array(liveLen);
  const groupSize: Uint8Array = new Uint8Array(liveLen);
  const singleCol: Int32Array = new Int32Array(liveLen);
  const singleCoef: Float64Array = new Float64Array(liveLen);
  const orderEntries: Int32Array | undefined = factorOrder?.entries;
  const orderStarts: Int32Array | undefined = factorOrder?.start;

  for (let i: number = 0; i < liveLen; ++i) {
    const r: number = live[i]!;
    const single: number = singleton[r]!;
    if (single >= 0) {
      kind[i] = 0;
      singleCol[i] = cols[single]!;
      singleCoef[i] = vals[single]!;
      continue;
    }
    if (ordered[r] === 1) {
      const begin: number = start[r]!;
      const end: number = start[r + 1]!;
      let strict: boolean = true;
      for (let a: number = begin + 1; a < end; ++a) {
        if (cols[a]! <= cols[a - 1]!) {
          strict = false;
          break;
        }
      }
      kind[i] = strict ? 1 : 2;
    } else if (factorOrder !== undefined) {
      kind[i] = 3;
    } else {
      kind[i] = 4;
    }
  }

  // Group 4, 3, or 2 consecutive strictly-increasing live rows with equal
  // sparsity (e.g. 3D XYZ contact/position blocks or 2D tangent pairs) so
  // they share one upper-band index traversal.
  for (let i: number = 0; i + 1 < liveLen; ++i) {
    if (kind[i] !== 1) continue;
    const r: number = live[i]!;
    const begin: number = start[r]!;
    const end: number = start[r + 1]!;
    const width: number = end - begin;
    if (width < 2) continue;
    let matched: number = 1;
    const maxG: number = liveLen - i < 4 ? liveLen - i : 4;
    for (let g: number = 1; g < maxG; ++g) {
      if (live[i + g] !== r + g) break;
      const gStart: number = begin + g * width;
      if (start[r + g + 1] !== gStart + width) break;
      let sameCols: boolean = true;
      for (let a: number = 0; a < width; ++a) {
        if (cols[begin + a] !== cols[gStart + a]) {
          sameCols = false;
          break;
        }
      }
      if (!sameCols) break;
      matched = g + 1;
    }
    if (matched >= 2) {
      stride[i] = width;
      groupSize[i] = matched;
      i += matched - 1;
    }
  }

  return (system: Float64Array[], stiff: Float64Array): void => {
    for (let i: number = 0; i < liveLen; ++i) {
      const r: number = live[i]!;
      const j: number = 2 * r;
      const first: number = stiff[j]! + stiff[j + 1]!;
      if (!(first > 0)) continue;
      const gSize: number = groupSize[i]!;
      if (gSize === 4) {
        const second: number = stiff[j + 2]! + stiff[j + 3]!;
        const third: number = stiff[j + 4]! + stiff[j + 5]!;
        const fourth: number = stiff[j + 6]! + stiff[j + 7]!;
        // A vanishing stiffness skips that row even when a product overflows.
        if (second > 0 && third > 0 && fourth > 0) {
          const width: number = stride[i]!;
          const begin: number = start[r]!;
          const end: number = begin + width;
          const w2Off: number = 2 * width;
          const w3Off: number = 3 * width;
          for (let a: number = begin; a < end; ++a) {
            const column: number = cols[a]!;
            const row: Float64Array = system[column]!;
            const v0: number = vals[a]!;
            const v1: number = vals[a + width]!;
            const v2: number = vals[a + w2Off]!;
            const v3: number = vals[a + w3Off]!;
            const w0: number = first * v0;
            const w1: number = second * v1;
            const w2: number = third * v2;
            const w3: number = fourth * v3;
            for (let b: number = a; b < end; ++b) {
              const offset: number = cols[b]! - column;
              row[offset] =
                row[offset]! +
                w0 * vals[b]! +
                w1 * vals[b + width]! +
                w2 * vals[b + w2Off]! +
                w3 * vals[b + w3Off]!;
            }
          }
          i += 3;
          continue;
        }
      } else if (gSize === 3) {
        const second: number = stiff[j + 2]! + stiff[j + 3]!;
        const third: number = stiff[j + 4]! + stiff[j + 5]!;
        if (second > 0 && third > 0) {
          const width: number = stride[i]!;
          const begin: number = start[r]!;
          const end: number = begin + width;
          const w2Off: number = 2 * width;
          for (let a: number = begin; a < end; ++a) {
            const column: number = cols[a]!;
            const row: Float64Array = system[column]!;
            const w0: number = first * vals[a]!;
            const w1: number = second * vals[a + width]!;
            const w2: number = third * vals[a + w2Off]!;
            for (let b: number = a; b < end; ++b) {
              const offset: number = cols[b]! - column;
              row[offset] =
                row[offset]! +
                w0 * vals[b]! +
                w1 * vals[b + width]! +
                w2 * vals[b + w2Off]!;
            }
          }
          i += 2;
          continue;
        }
      } else if (gSize === 2) {
        const second: number = stiff[j + 2]! + stiff[j + 3]!;
        if (second > 0) {
          const width: number = stride[i]!;
          const begin: number = start[r]!;
          const end: number = begin + width;
          for (let a: number = begin; a < end; ++a) {
            const column: number = cols[a]!;
            const row: Float64Array = system[column]!;
            const w0: number = first * vals[a]!;
            const w1: number = second * vals[a + width]!;
            for (let b: number = a; b < end; ++b) {
              const offset: number = cols[b]! - column;
              row[offset] =
                row[offset]! + w0 * vals[b]! + w1 * vals[b + width]!;
            }
          }
          i += 1;
          continue;
        }
      }
      const k: number = kind[i]!;
      if (k === 0) {
        const c: number = singleCoef[i]!;
        const row: Float64Array = system[singleCol[i]!]!;
        row[0] = row[0]! + first * c * c;
      } else if (k === 1) {
        const begin: number = start[r]!;
        const end: number = start[r + 1]!;
        for (let a: number = begin; a < end; ++a) {
          const col: number = cols[a]!;
          const row: Float64Array = system[col]!;
          const va: number = vals[a]!;
          const weighted: number = first * va;
          row[0] = row[0]! + weighted * va;
          for (let b: number = a + 1; b < end; ++b) {
            const offset: number = cols[b]! - col;
            row[offset] = row[offset]! + weighted * vals[b]!;
          }
        }
      } else if (k === 2) {
        const begin: number = start[r]!;
        const end: number = start[r + 1]!;
        let firstPos: number = begin;
        for (let a: number = begin; a < end; ++a) {
          const col: number = cols[a]!;
          const row: Float64Array = system[col]!;
          const weighted: number = first * vals[a]!;
          while (cols[firstPos]! < col) ++firstPos;
          for (let b: number = firstPos; b < end; ++b) {
            const offset: number = cols[b]! - col;
            row[offset] = row[offset]! + weighted * vals[b]!;
          }
        }
      } else if (k === 3) {
        const begin: number = start[r]!;
        const end: number = start[r + 1]!;
        const orderStart: number = orderStarts![r] ?? 0;
        let firstPos: number = begin;
        for (let a: number = begin; a < end; ++a) {
          const position: number = orderEntries![orderStart + a - begin]!;
          const col: number = cols[position]!;
          const row: Float64Array = system[col]!;
          const weighted: number = first * vals[position]!;
          while (cols[orderEntries![orderStart + firstPos - begin]!]! < col)
            ++firstPos;
          for (let b: number = firstPos; b < end; ++b) {
            const other: number = orderEntries![orderStart + b - begin]!;
            const offset: number = cols[other]! - col;
            row[offset] = row[offset]! + weighted * vals[other]!;
          }
        }
      } else {
        const begin: number = start[r]!;
        const end: number = start[r + 1]!;
        for (let a: number = begin; a < end; ++a) {
          const col: number = cols[a]!;
          const row: Float64Array = system[col]!;
          const weighted: number = first * vals[a]!;
          for (let b: number = begin; b < end; ++b) {
            const otherCol: number = cols[b]!;
            if (otherCol < col) continue;
            const offset: number = otherCol - col;
            row[offset] = row[offset]! + weighted * vals[b]!;
          }
        }
      }
    }
  };
}
