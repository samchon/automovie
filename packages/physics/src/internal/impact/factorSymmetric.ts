import type { ISymmetricFactor } from "./ISymmetricFactor";

/**
 * Factor a symmetric positive-semidefinite matrix in a single pass, skipping any zero-diagonal
 * or linearly dependent rows instead of restarting factorization for each dropped row.
 *
 * The rows are scaled to a diagonal of 1 first, so masses of a gram and of a ton in one
 * matrix keep the same share of their digits. A pivot below `activeCount * Number.EPSILON`
 * marks a dependent or massless row, which is excluded and reported in `dropped`.
 *
 * @param matrix Row by row. Only its lower half is read.
 */
export function factorSymmetric(
  matrix: Float64Array,
  size: number,
): ISymmetricFactor & { readonly kept: readonly number[]; readonly dropped: readonly number[] } {
  const fullScale: Float64Array = new Float64Array(size);
  const fullLower: Float64Array = new Float64Array(size * size);
  const kept: number[] = [];
  const dropped: number[] = [];
  for (let row: number = 0; row < size; ++row) {
    const own: number = matrix[row * size + row]!;
    if (own <= 0) {
      dropped.push(row);
      continue;
    }
    const sRow: number = Math.sqrt(own);
    fullScale[row] = sRow;
    const nextCount: number = kept.length + 1;
    let pivot: number = 1;
    for (let ci: number = 0; ci < kept.length; ++ci) {
      const col: number = kept[ci]!;
      let rest: number = matrix[row * size + col]! / (sRow * fullScale[col]!);
      for (let ki: number = 0; ki < ci; ++ki) {
        const k: number = kept[ki]!;
        rest -= fullLower[row * size + k]! * fullLower[col * size + k]! * fullLower[k * size + k]!;
      }
      const share: number = rest / fullLower[col * size + col]!;
      fullLower[row * size + col] = share;
      pivot -= share * rest;
    }
    const firm: boolean = pivot > nextCount * Number.EPSILON;
    if (!firm) {
      dropped.push(row);
      continue;
    }
    fullLower[row * size + row] = pivot;
    kept.push(row);
  }
  const keptSize: number = kept.length;
  if (keptSize === size)
    return { size, lower: fullLower, scale: fullScale, broken: -1, kept, dropped };
  const lower: Float64Array = new Float64Array(keptSize * keptSize);
  const scale: Float64Array = new Float64Array(keptSize);
  for (let i: number = 0; i < keptSize; ++i) {
    const r: number = kept[i]!;
    scale[i] = fullScale[r]!;
    for (let j: number = 0; j <= i; ++j)
      lower[i * keptSize + j] = fullLower[r * size + kept[j]!]!;
  }
  return { size: keptSize, lower, scale, broken: -1, kept, dropped };
}
