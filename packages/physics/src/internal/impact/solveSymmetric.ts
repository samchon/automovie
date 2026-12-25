import type { ISymmetricFactor } from "./ISymmetricFactor";

/** Solve a factored symmetric matrix for one right side. */
export function solveSymmetric(
  { size, lower, scale }: ISymmetricFactor,
  right: Float64Array,
): Float64Array {
  const result: Float64Array = right.map((value, row) => value / scale[row]);
  for (let row: number = 0; row < size; ++row)
    for (let k: number = 0; k < row; ++k)
      result[row] -= lower[row * size +
      k] * result[k];
  for (let row: number = size - 1; row >= 0; --row) {
    result[row] /= lower[row * size + row];
    for (let k: number = row +
      1; k < size; ++k)
      result[row] -= lower[k * size +
      row] * result[k];
  }
  for (let row: number = 0; row < size; ++row) result[row] /= scale[row];
  return result;
}
