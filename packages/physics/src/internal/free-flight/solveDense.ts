/**
 * Solve a small square system by elimination with the greatest pivot of each column.
 *
 * @param matrix Row by row. It is not changed.
 * @returns The solution, with numbers that are none when the matrix is singular.
 */
export function solveDense(
  matrix: ArrayLike<number>,
  right: ArrayLike<number>,
): Float64Array {
  const size: number = right.length;
  const rows: readonly Float64Array[] = Array.from({ length: size }, (_, row) =>
    Float64Array.from({ length: size + 1 }, (_value, column) => (column < size
      ? matrix[size * row + column]
      : right[row])),
  );
  const order: Float64Array[] = [...rows];
  for (let pivot: number = 0; pivot < size; ++pivot) {
    let best: number = pivot;
    for (let row: number = pivot +
      1; row < size; ++row)
      if (
      Math.abs(order[row][pivot]) >
      Math.abs(order[best][pivot])
    )
      best = row;
    [order[pivot], order[best]] = [order[best], order[pivot]];
    for (let row: number = pivot + 1; row < size; ++row) {
      const share: number = order[row][pivot] / order[pivot][pivot];
      for (let column: number = pivot; column <= size; ++column)
        order[row][column] -= share * order[pivot][column];
    }
  }
  const out: Float64Array = new Float64Array(size);
  for (let row: number = size - 1; row >= 0; --row) {
    let sum: number = order[row][size];
    for (let column: number = row +
      1; column < size; ++column)
      sum -= order[row][column] * out[column];
    out[row] = sum / order[row][row];
  }
  return out;
}
