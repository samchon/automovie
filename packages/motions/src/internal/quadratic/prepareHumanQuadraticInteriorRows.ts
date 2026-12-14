import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import { prepareHumanQuadraticRow } from "./prepareHumanQuadraticRow";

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
  const { start, cols, vals }: IHumanQuadraticBandScaled = s;
  const scalar: ReturnType<typeof prepareHumanQuadraticRow>[] = Array.from(
    live,
    (r: number): ReturnType<typeof prepareHumanQuadraticRow> =>
      prepareHumanQuadraticRow(s, r),
  );
  const stride: Int32Array = new Int32Array(live.length);
  for (let i: number = 0; i + 3 < live.length; ++i) {
    const r: number = live[i]!;
    if (live[i + 3] !== r + 3) continue;
    const begin: number = start[r]!;
    const end: number = start[r + 1]!;
    const width: number = end - begin;
    if (
      width < 2 ||
      start[r + 2] !== end + width ||
      start[r + 3] !== end + 2 * width ||
      start[r + 4] !== end + 3 * width
    )
      continue;
    let a: number = begin;
    for (; a < end; ++a) {
      const column: number = cols[a]!;
      if (
        (a > begin && column <= cols[a - 1]!) ||
        column !== cols[a + width] ||
        column !== cols[a + 2 * width] ||
        column !== cols[a + 3 * width]
      )
        break;
    }
    if (a === end) {
      stride[i] = width;
      i += 3;
    }
  }
  return (system: Float64Array[], stiff: Float64Array): void => {
    for (let i: number = 0; i < live.length; ++i) {
      const r: number = live[i]!;
      const j: number = 2 * r;
      const first: number = stiff[j]! + stiff[j + 1]!;
      if (!(first > 0)) continue;
      const width: number = stride[i]!;
      if (width === 0) {
        scalar[i]!(system, first);
        continue;
      }
      const second: number = stiff[j + 2]! + stiff[j + 3]!;
      const third: number = stiff[j + 4]! + stiff[j + 5]!;
      const fourth: number = stiff[j + 6]! + stiff[j + 7]!;
      // A vanishing stiffness skips that row even when a product overflows.
      if (!(second > 0 && third > 0 && fourth > 0)) {
        scalar[i]!(system, first);
        continue;
      }
      const begin: number = start[r]!;
      const end: number = begin + width;
      for (let a: number = begin; a < end; ++a) {
        const column: number = cols[a]!;
        const row: Float64Array = system[column]!;
        const w0: number = first * vals[a]!;
        const w1: number = second * vals[a + width]!;
        const w2: number = third * vals[a + 2 * width]!;
        const w3: number = fourth * vals[a + 3 * width]!;
        for (let b: number = a; b < end; ++b) {
          const offset: number = cols[b]! - column;
          row[offset] =
            row[offset]! +
            w0 * vals[b]! +
            w1 * vals[b + width]! +
            w2 * vals[b + 2 * width]! +
            w3 * vals[b + 3 * width]!;
        }
      }
      i += 3;
    }
  };
}
