import type { ISymmetricFactor } from "./ISymmetricFactor";

/** Solve a factored symmetric matrix for one right side. */
export function solveSymmetric(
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
