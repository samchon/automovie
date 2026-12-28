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
  const aug: Float64Array = new Float64Array(size * width);
  const order: Int32Array = new Int32Array(size);
  for (let row: number = 0; row < size; ++row) {
    order[row] = row;
    const dst: number = row * width;
    const matBase: number = row * size;
    const rhsBase: number = row * count;
    for (let col: number = 0; col < size; ++col)
      aug[dst + col] = matrix[matBase + col]!;
    for (let side: number = 0; side < count; ++side)
      aug[dst + size + side] = right[rhsBase + side]!;
  }
  for (let pivot: number = 0; pivot < size; ++pivot) {
    let best: number = pivot;
    let bestVal: number = Math.abs(aug[order[pivot]! * width + pivot]!);
    for (let row: number = pivot + 1; row < size; ++row) {
      const val: number = Math.abs(aug[order[row]! * width + pivot]!);
      if (val > bestVal) {
        bestVal = val;
        best = row;
      }
    }
    if (best !== pivot) {
      const tmp: number = order[pivot]!;
      order[pivot] = order[best]!;
      order[best] = tmp;
    }
    const pOff: number = order[pivot]! * width;
    const diag: number = aug[pOff + pivot]!;
    for (let row: number = pivot + 1; row < size; ++row) {
      const rOff: number = order[row]! * width;
      const share: number = aug[rOff + pivot]! / diag;
      for (let col: number = pivot; col < width; ++col)
        aug[rOff + col]! -= share * aug[pOff + col]!;
    }
  }
  const out: Float64Array = new Float64Array(size * count);
  for (let row: number = size - 1; row >= 0; --row) {
    const rOff: number = order[row]! * width;
    const diag: number = aug[rOff + row]!;
    for (let side: number = 0; side < count; ++side) {
      let sum: number = aug[rOff + size + side]!;
      for (let col: number = row + 1; col < size; ++col)
        sum -= aug[rOff + col]! * out[count * col + side]!;
      out[count * row + side] = sum / diag;
    }
  }
  return out;
}
