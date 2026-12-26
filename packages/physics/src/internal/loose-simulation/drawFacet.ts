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
  const a: number = 3 * corners[0];
  const b: number = 3 * corners[1];
  const c: number = 3 * corners[2];
  const start: number = 6 * cell;
  const ua: number = slopes[start];
  const va: number = slopes[start + 1];
  const ub: number = slopes[start + 2];
  const vb: number = slopes[start + 3];
  const uc: number = slopes[start + 4];
  const vc: number = slopes[start + 5];
  for (let axis: number = 0; axis < 3; ++axis) {
    const x: number = places[a + axis];
    const y: number = places[b + axis];
    const z: number = places[c + axis];
    // Accumulate from positive zero in corner order, including for signed zeros.
    out[axis] = 0 + ua * x + ub * y + uc * z;
    out[3 + axis] = 0 + va * x + vb * y + vc * z;
  }
  if (out.length > 6) out.fill(0, 6);
  return out;
}
