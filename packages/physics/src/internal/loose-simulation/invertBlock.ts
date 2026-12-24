/**
 * Turn a small square block into its inverse, with the greatest pivot of each column.
 *
 * @param at First number of the block, which stands row by row.
 * @returns Whether it has an inverse. Else the block holds nothing of use.
 */
export function invertBlock(
  values: Float64Array,
  at: number,
  size: number,
): boolean {
  if (size === 1) {
    if (!(Math.abs(values[at]) > 0)) return false;
    values[at] = 1 / values[at];
    return true;
  }
  const wide: number = 2 * size;
  const rows: Float64Array = new Float64Array(size * wide);
  for (let row: number = 0; row < size; ++row) {
    for (let column: number = 0; column < size; ++column)
      rows[wide * row +
      column] = values[at +
      size * row +
      column];
    rows[wide * row + size + row] = 1;
  }
  for (let pivot: number = 0; pivot < size; ++pivot) {
    let best: number = pivot;
    for (let row: number = pivot + 1; row < size; ++row)
      if (
        Math.abs(rows[wide * row + pivot]) >
        Math.abs(rows[wide * best + pivot])
      )
        best = row;
    const head: number = rows[wide * best + pivot];
    if (!(Math.abs(head) > 0)) return false;
    for (let column: number = 0; column < wide; ++column) {
      const kept: number = rows[wide * pivot + column];
      rows[wide * pivot + column] = rows[wide * best + column] / head;
      if (best !== pivot) rows[wide * best + column] = kept;
    }
    for (let row: number = 0; row < size; ++row) {
      if (row === pivot) continue;
      const share: number = rows[wide * row + pivot];
      if (share === 0) continue;
      for (let column: number = 0; column < wide; ++column)
        rows[wide * row +
        column] -= share * rows[wide * pivot +
        column];
    }
  }
  for (let row: number = 0; row < size; ++row)
    for (let column: number = 0; column < size; ++column)
      values[at +
      size * row +
      column] = rows[wide * row +
      size +
      column];
  return true;
}
