import type { ISymmetricFactor } from "./ISymmetricFactor";

/**
 * Compute the unscaled half-factor solve `z = (S L S⁻¹)⁻¹ r` (for dense `S L D Lᵀ S`)
 * or `z = (S Lᵀ S⁻¹)⁻¹ r` (for branch-induced `S Lᵀ D L S`) so `Σ z_a[k] * z_b[k] / (M_kk D_k)`
 * equals `r_aᵀ M⁻¹ r_b` with one triangular pass and without squaring `1 / sqrt(M_kk)`.
 */
export function solveHalfSymmetric(
  { size, lower, scale, parents, unscaled }: ISymmetricFactor,
  right: Float64Array,
): Float64Array {
  const result: Float64Array = right.slice();
  if (parents) {
    if (unscaled) {
      for (let k: number = size - 1; k >= 0; --k) {
        const zk: number = result[k]!;
        if (zk === 0) continue;
        for (let i: number = parents[k]!; i >= 0; i = parents[i]!) {
          const lki: number = lower[k * size + i]!;
          if (lki !== 0) result[i] -= lki * zk;
        }
      }
    } else {
      for (let k: number = size - 1; k >= 0; --k) {
        const zk: number = result[k]!;
        if (zk === 0) continue;
        const invSk: number = 1 / scale[k]!;
        for (let i: number = parents[k]!; i >= 0; i = parents[i]!) {
          const lki: number = lower[k * size + i]!;
          if (lki !== 0) result[i] -= lki * (scale[i]! * invSk) * zk;
        }
      }
    }
  } else if (unscaled) {
    for (let row: number = 0; row < size; ++row) {
      let sum: number = result[row]!;
      for (let k: number = 0; k < row; ++k) {
        const rk: number = result[k]!;
        if (rk === 0) continue;
        const lrk: number = lower[row * size + k]!;
        if (lrk !== 0) sum -= lrk * rk;
      }
      result[row] = sum;
    }
  } else {
    for (let row: number = 0; row < size; ++row) {
      let sum: number = result[row]!;
      const sRow: number = scale[row]!;
      for (let k: number = 0; k < row; ++k) {
        const rk: number = result[k]!;
        if (rk === 0) continue;
        const lrk: number = lower[row * size + k]!;
        if (lrk !== 0) sum -= lrk * (sRow / scale[k]!) * rk;
      }
      result[row] = sum;
    }
  }
  return result;
}
