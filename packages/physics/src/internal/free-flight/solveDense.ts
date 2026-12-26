/**
 * Solve a small square system by elimination with the greatest pivot of each column.
 *
 * @param matrix Row by row. It is not changed.
 * @param right Row by row, with one number in each for each right side.
 * @param count Number of right sides. They share one elimination.
 * @returns The solutions, laid as the right sides are, with numbers that are none when the matrix is singular.
 */
export function solveDense(
  matrix: ArrayLike<number>,
  right: ArrayLike<number>,
  count: number = 1,
): Float64Array {
  const size: number = right.length / count;
  const width: number = size + count;
  const rows: readonly Float64Array[] = Array.from({ length: size }, (_, row) =>
    Float64Array.from({ length: width }, (_value, column) => (column < size
      ? matrix[size * row + column]
      : right[count * row + column - size])),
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
      for (let column: number = pivot; column < width; ++column)
        order[row][column] -= share * order[pivot][column];
    }
  }
  const out: Float64Array = new Float64Array(size * count);
  for (let row: number = size - 1; row >= 0; --row)
    for (let side: number = 0; side < count; ++side) {
      let sum: number = order[row][size + side];
      for (let column: number = row +
        1; column < size; ++column)
        sum -= order[row][column] * out[count * column + side];
      out[count * row + side] = sum / order[row][row];
    }
  return out;
}
