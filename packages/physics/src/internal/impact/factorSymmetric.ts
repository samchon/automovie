import type { ISymmetricFactor } from "./ISymmetricFactor";

/**
 * Factor a symmetric positive-semidefinite matrix in a single pass, skipping any zero-diagonal
 * or linearly dependent rows instead of restarting factorization for each dropped row.
 *
 * When `parents` describes a branch-induced tree sparsity pattern (each non-root row `i`
 * has `0 <= parents[i] < i` and off-diagonals vanish outside ancestor chains), factors in
 * Featherstone's reverse leaf-to-root `S Lᵀ D L S` order with zero fill-in, falling back to
 * dense single-pass `S L D Lᵀ S` if any row is massless or linearly dependent.
 *
 * The rows are scaled to a diagonal of 1 first, so masses of a gram and of a ton in one
 * matrix keep the same share of their digits. A pivot below `activeCount * Number.EPSILON`
 * marks a dependent or massless row, which is excluded and reported in `dropped`.
 *
 * @param matrix Row by row. Only its lower half is read.
 * @param parents Optional ancestor parent index per row (`-1` for roots).
 */
export function factorSymmetric(
  matrix: Float64Array,
  size: number,
  parents?: Int32Array,
): ISymmetricFactor & { readonly kept: readonly number[]; readonly dropped: readonly number[] } {
  if (parents && size > 0) {
    const sparse = factorBranchInduced(matrix, size, parents);
    if (sparse) return sparse;
  }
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
  if (keptSize === size) {
    const diag: Float64Array = new Float64Array(size);
    for (let i: number = 0; i < size; ++i)
      diag[i] = matrix[i * size + i]! * fullLower[i * size + i]!;
    return { size, lower: fullLower, scale: fullScale, broken: -1, diag, kept, dropped };
  }
  const lower: Float64Array = new Float64Array(keptSize * keptSize);
  const scale: Float64Array = new Float64Array(keptSize);
  const diag: Float64Array = new Float64Array(keptSize);
  for (let i: number = 0; i < keptSize; ++i) {
    const r: number = kept[i]!;
    scale[i] = fullScale[r]!;
    diag[i] = matrix[r * size + r]! * fullLower[r * size + r]!;
    for (let j: number = 0; j <= i; ++j)
      lower[i * keptSize + j] = fullLower[r * size + kept[j]!]!;
  }
  return { size: keptSize, lower, scale, broken: -1, diag, kept, dropped };
}

function factorBranchInduced(
  matrix: Float64Array,
  size: number,
  parents: Int32Array,
): (ISymmetricFactor & { readonly kept: readonly number[]; readonly dropped: readonly number[] }) | null {
  const scale: Float64Array = new Float64Array(size);
  for (let row: number = 0; row < size; ++row) {
    const own: number = matrix[row * size + row]!;
    if (own <= 0) return null;
    scale[row] = Math.sqrt(own);
  }
  const lower: Float64Array = new Float64Array(size * size);
  for (let i: number = 0; i < size; ++i) {
    lower[i * size + i] = 1;
    const si: number = scale[i]!;
    for (let j: number = parents[i]!; j >= 0; j = parents[j]!)
      lower[i * size + j] = matrix[i * size + j]! / (si * scale[j]!);
  }
  const diag: Float64Array = new Float64Array(size);
  // Defer numerically uncertain near-dependent factors to declaration-order dense elimination
  // so reverse pivot rounding cannot accept a row that the ordered dense solver drops.
  const limit: number = 64 * size * Number.EPSILON;
  for (let k: number = size - 1; k >= 0; --k) {
    const pivot: number = lower[k * size + k]!;
    const firm: boolean = pivot > limit;
    if (!firm) return null;
    diag[k] = matrix[k * size + k]! * pivot;
    // Update ancestor Schur complements before overwriting `lower[k * size + i]` with `lki`.
    // Because `i` walks strictly upward (`parents[k] > parents[parents[k]] > ...`) and `j <= i`,
    // every `lower[k * size + j]` read by the inner loop still holds its unscaled work value.
    for (let i: number = parents[k]!; i >= 0; i = parents[i]!) {
      const lki: number = lower[k * size + i]! / pivot;
      for (let j: number = i; j >= 0; j = parents[j]!)
        lower[i * size + j] -= lki * lower[k * size + j]!;
      lower[k * size + i] = lki;
    }
  }
  const kept: number[] = Array.from({ length: size }, (_, i) => i);
  return { size, lower, scale, broken: -1, parents, diag, kept, dropped: [] };
}
