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
  out: Float64Array = new Float64Array(9),
): Float64Array {
  out.fill(0, 0, 9);
  for (let corner: number = 0; corner < 4; ++corner) {
    const p3: number = 3 * corners[corner]!;
    const px: number = places[p3]!;
    const py: number = places[p3 + 1]!;
    const pz: number = places[p3 + 2]!;
    const sAt: number = at + 3 * corner;
    const s0: number = slopes[sAt]!;
    const s1: number = slopes[sAt + 1]!;
    const s2: number = slopes[sAt + 2]!;
    out[0]! += px * s0;
    out[1]! += px * s1;
    out[2]! += px * s2;
    out[3]! += py * s0;
    out[4]! += py * s1;
    out[5]! += py * s2;
    out[6]! += pz * s0;
    out[7]! += pz * s1;
    out[8]! += pz * s2;
  }
  return out;
}
