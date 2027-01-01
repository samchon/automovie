/** Share of its number on the diagonal below which what is left of a row is rounding, so that it follows from the rows before. */
const LEAST: number = 1 / 1_073_741_824;

/**
 * Solve a small symmetric system that is nowhere negative. A row that follows from those before it gets 0.
 *
 * @param matrix Row by row. It is written over.
 * @param right It becomes the solution.
 * @param pivots Private scratch with one entry per row.
 */
export function solveSmall(
  matrix: Float64Array,
  right: Float64Array,
  pivots: Float64Array = new Float64Array(right.length),
): void {
  const size: number = right.length;
  for (let k: number = 0; k < size; ++k)
    pivots[k] = matrix[(size +
    1) *
    k] * LEAST;
  for (let k: number = 0; k < size; ++k) {
    const pivot: number = matrix[(size + 1) * k];
    if (pivot <= pivots[k]) {
      pivots[k] = 0;
      continue;
    }
    pivots[k] = pivot;
    for (let row: number = k + 1; row < size; ++row) {
      const share: number = matrix[size * k + row] / pivot;
      if (share === 0) continue;
      for (let column: number = row; column < size; ++column)
        matrix[size * row +
        column] -= share * matrix[size * k +
        column];
      right[row] -= share * right[k];
    }
  }
  for (let k: number = size - 1; k >= 0; --k) {
    if (pivots[k] === 0) {
      right[k] = 0;
      continue;
    }
    let sum: number = right[k];
    for (let column: number = k +
      1; column < size; ++column)
      sum -= matrix[size * k +
      column] * right[column];
    right[k] = sum / pivots[k];
  }
}
