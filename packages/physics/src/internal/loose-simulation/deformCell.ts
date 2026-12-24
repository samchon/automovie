/**
 * Read how a tetrahedron has changed its shape: nine numbers row by row, whose columns tell where the axes of the
 * shape that it keeps now lead.
 *
 * @param slopes Twelve numbers of it from `at` on, as `ILooseVolume.slopes` states them.
 * @param corners Numbers of its points.
 */
export function deformCell(
  places: Float64Array,
  slopes: ArrayLike<number>,
  at: number,
  corners: ArrayLike<number>,
): Float64Array {
  const out: Float64Array = new Float64Array(9);
  for (let corner: number = 0; corner < 4; ++corner)
    for (let row: number = 0; row < 3; ++row)
      for (let column: number = 0; column < 3; ++column)
        out[3 * row +
        column] += places[3 * corners[corner] +
        row] * slopes[at +
        3 * corner +
        column];
  return out;
}
