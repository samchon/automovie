/**
 * Write how the corners of a tetrahedron make up its change against the shape that it keeps.
 *
 * @param slopes Twelve numbers from `12 * cell` on against its rest shape.
 * @param wear Nine numbers from `9 * cell` on: the matrix that takes the shape that it keeps back to the rest shape.
 */
export function keepSlopes(
  slopes: ArrayLike<number>,
  wear: ArrayLike<number>,
  cell: number,
): Float64Array {
  const out: Float64Array = new Float64Array(12);
  for (let corner: number = 0; corner < 4; ++corner)
    for (let column: number = 0; column < 3; ++column)
      for (let k: number = 0; k < 3; ++k)
        out[3 * corner +
        column] += slopes[12 * cell +
        3 * corner +
        k] * wear[9 * cell +
        3 * k +
        column];
  return out;
}
