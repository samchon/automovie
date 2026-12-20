/** The two oriented surface triangles of every lattice quad, in row order. */
export function softBodyTriangleIndices(
  columns: number,
  rows: number,
): number[] {
  const indices: number[] = [];
  for (let row: number = 0; row + 1 < rows; ++row)
    for (let column: number = 0; column + 1 < columns; ++column) {
      const here: number = row * columns + column;
      const ahead: number = here + columns;
      indices.push(here, ahead, here + 1, here + 1, ahead, ahead + 1);
    }
  return indices;
}
