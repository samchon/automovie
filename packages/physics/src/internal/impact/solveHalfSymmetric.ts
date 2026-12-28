import type { ISymmetricFactor } from "./ISymmetricFactor";

/**
 * Compute the half-factor solve `D^{-1/2} L^{-1} S^{-1} r` (for dense `S L D Lᵀ S`)
 * or `D^{-1/2} L^{-T} S^{-1} r` (for branch-induced `S Lᵀ D L S`) so two rows' dot
 * product `w_a · w_b` equals `r_aᵀ M^{-1} r_b` with one triangular pass instead of two.
 */
export function solveHalfSymmetric(
  { size, lower, scale, parents }: ISymmetricFactor,
  right: Float64Array,
): Float64Array {
  const result: Float64Array = new Float64Array(size);
  for (let row: number = 0; row < size; ++row)
    result[row] = right[row]! / scale[row]!;
  if (parents) {
    for (let k: number = size - 1; k >= 0; --k) {
      const zk: number = result[k]!;
      if (zk === 0) continue;
      for (let i: number = parents[k]!; i >= 0; i = parents[i]!)
        result[i] -= lower[k * size + i]! * zk;
    }
    for (let k: number = 0; k < size; ++k) {
      const zk: number = result[k]!;
      if (zk !== 0) result[k] = zk / Math.sqrt(lower[k * size + k]!);
    }
  } else {
    for (let row: number = 0; row < size; ++row) {
      let sum: number = result[row]!;
      for (let k: number = 0; k < row; ++k) {
        const rk: number = result[k]!;
        if (rk !== 0) sum -= lower[row * size + k]! * rk;
      }
      result[row] = sum;
    }
    for (let row: number = 0; row < size; ++row) {
      const zr: number = result[row]!;
      if (zr !== 0) result[row] = zr / Math.sqrt(lower[row * size + row]!);
    }
  }
  return result;
}
