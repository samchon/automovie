import type { ISymmetricFactor } from "./ISymmetricFactor";

/**
 * Factor a symmetric positive matrix once for many right sides.
 *
 * The rows are scaled to a diagonal of 1 first, so masses of a gram and of a ton in one
 * matrix keep the same share of their digits. A pivot below `size 2^-52` of that is
 * what rounding leaves of nothing.
 *
 * @param matrix Row by row. Only its lower half is read.
 */
export function factorSymmetric(
  matrix: Float64Array,
  size: number,
): ISymmetricFactor {
  const lower: Float64Array = new Float64Array(size * size);
  const scale: Float64Array = new Float64Array(size);
  for (let row: number = 0; row < size; ++row) {
    const own: number = matrix[row * size + row];
    if (own <= 0) return { size, lower, scale, broken: row };
    scale[row] = Math.sqrt(own);
  }
  for (let row: number = 0; row < size; ++row) {
    let pivot: number = 1;
    for (let column: number = 0; column < row; ++column) {
      let rest: number = matrix[row * size +
        column] /
        (scale[row] *
        scale[column]);
      for (let k: number = 0; k < column; ++k)
        rest -=
          lower[row * size +
          k] * lower[column * size +
          k] * lower[k * size +
          k];
      const share: number = rest / lower[column * size + column];
      lower[row * size + column] = share;
      pivot -= share * rest;
    }
    const firm: boolean = pivot > size * Number.EPSILON;
    if (!firm) return { size, lower, scale, broken: row };
    lower[row * size + row] = pivot;
  }
  return { size, lower, scale, broken: -1 };
}
