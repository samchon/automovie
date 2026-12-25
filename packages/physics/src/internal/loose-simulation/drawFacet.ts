/**
 * Read where both threads of a triangle lead at some places: six numbers, the first direction and that across
 * it. Without strain they are unit directions at a right angle.
 *
 * @param slopes Six numbers for each triangle, as `ILooseSheet.slopes` states them.
 * @param corners Numbers of its points.
 * @param out The list to write them into.
 */
export function drawFacet(
  places: Float64Array,
  slopes: Float64Array,
  cell: number,
  corners: ArrayLike<number>,
  out: Float64Array = new Float64Array(6),
): Float64Array {
  out.fill(0);
  for (let corner: number = 0; corner < 3; ++corner)
    for (let axis: number = 0; axis < 3; ++axis) {
      const place: number = places[3 * corners[corner] + axis];
      out[axis] += slopes[6 * cell + 2 * corner] * place;
      out[3 + axis] += slopes[6 * cell + 2 * corner + 1] * place;
    }
  return out;
}
