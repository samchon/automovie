import type { ISymmetricFactor } from "./ISymmetricFactor";

/**
 * Solve a factored symmetric matrix for one right side.
 *
 * When exact unscaled diagonal pivots `diag` (`M_kk * D_k`) are present, solves using
 * `(S L^T S⁻¹)` / `(S L S⁻¹)` and divides once by `diag[k]` so diagonal masses such as
 * `m = 2 kg` avoid dividing twice by `Math.sqrt(m)` and preserve exact quotients.
 */
export function solveSymmetric(
  { size, lower, scale, parents, diag, unscaled }: ISymmetricFactor,
  right: Float64Array,
): Float64Array {
  if (diag !== undefined) {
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
        for (let k: number = 0; k < size; ++k) result[k] /= diag[k]!;
        for (let k: number = 0; k < size; ++k) {
          let sum: number = result[k]!;
          for (let i: number = parents[k]!; i >= 0; i = parents[i]!) {
            const lki: number = lower[k * size + i]!;
            if (lki !== 0) sum -= lki * result[i]!;
          }
          result[k] = sum;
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
        for (let k: number = 0; k < size; ++k) result[k] /= diag[k]!;
        for (let k: number = 0; k < size; ++k) {
          let sum: number = result[k]!;
          const invSk: number = 1 / scale[k]!;
          for (let i: number = parents[k]!; i >= 0; i = parents[i]!) {
            const lki: number = lower[k * size + i]!;
            if (lki !== 0) sum -= lki * (scale[i]! * invSk) * result[i]!;
          }
          result[k] = sum;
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
      for (let row: number = size - 1; row >= 0; --row) {
        let sum: number = result[row]! / diag[row]!;
        for (let k: number = row + 1; k < size; ++k) {
          const xk: number = result[k]!;
          if (xk === 0) continue;
          const lkr: number = lower[k * size + row]!;
          if (lkr !== 0) sum -= lkr * xk;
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
      for (let row: number = size - 1; row >= 0; --row) {
        let sum: number = result[row]! / diag[row]!;
        const invSRow: number = 1 / scale[row]!;
        for (let k: number = row + 1; k < size; ++k) {
          const xk: number = result[k]!;
          if (xk === 0) continue;
          const lkr: number = lower[k * size + row]!;
          if (lkr !== 0) sum -= lkr * (scale[k]! * invSRow) * xk;
        }
        result[row] = sum;
      }
    }
    return result;
  }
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
    for (let k: number = 0; k < size; ++k)
      result[k] /= lower[k * size + k]!;
    for (let k: number = 0; k < size; ++k) {
      let sum: number = result[k]!;
      for (let i: number = parents[k]!; i >= 0; i = parents[i]!)
        sum -= lower[k * size + i]! * result[i]!;
      result[k] = sum;
    }
  } else {
    for (let row: number = 0; row < size; ++row)
      for (let k: number = 0; k < row; ++k)
        result[row] -= lower[row * size + k]! * result[k]!;
    for (let row: number = size - 1; row >= 0; --row) {
      result[row] /= lower[row * size + row]!;
      for (let k: number = row + 1; k < size; ++k)
        result[row] -= lower[k * size + row]! * result[k]!;
    }
  }
  for (let row: number = 0; row < size; ++row) result[row] /= scale[row]!;
  return result;
}
