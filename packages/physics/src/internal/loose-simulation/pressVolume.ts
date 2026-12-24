import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseVolume } from "./ILooseVolume";
import { deformCell } from "./deformCell";
import { keepSlopes } from "./keepSlopes";
import { moveRows } from "./moveRows";
import { readDrift } from "./readDrift";

/**
 * Bring each tetrahedron of a volume to its shape and its size, both together.
 *
 * With `m = E / (2 (1 + n))` the first condition is the length of its change of shape with the give
 * `1 / (m V)`. The second one is its size against 1 plus `1 - 2 n`, with the give `(1 - 2 n) / (m V)`, so
 * that both balance where nothing strains it. Matter that keeps its size has no give there and is no other
 * case.
 *
 * @param shape The volume at its present rest shape.
 * @param wear Nine numbers of each tetrahedron that tell the shape that it keeps.
 * @param cells The tetrahedra in the order in which they are solved.
 * @param lag Share by which its stress runs ahead of its strain.
 * @returns What each tetrahedron gave for its size, newton metres.
 * @reference Macklin and Müller, A constraint-based formulation of stable Neo-Hookean materials, MIG 2021.
 */
export function pressVolume(
  sweep: ILooseSweep,
  { first, volume: { stiffness, contraction }, mesh: { cells: corners }, sizes, slopes }: ILooseVolume,
  wear: Float64Array,
  cells: readonly number[],
  lag: number,
): Float64Array {
  const rigidity: number = stiffness / (2 * (1 + contraction));
  const open: number = 1 - 2 * contraction;
  const forces: Float64Array = new Float64Array(sizes.length);
  for (const cell of cells) {
    if (!(sizes[cell] > 0)) continue;
    const points: readonly number[] = [0, 1, 2, 3].map(
      (corner) => first + corners[4 * cell + corner],
    );
    const own: Float64Array = keepSlopes(slopes, wear, cell);
    const f: Float64Array = deformCell(sweep.places, own, 0, points);
    const long: number = Math.sqrt(
      f.reduce((sum, value) => sum + value * value, 0),
    );
    // How the size grows with each number of the change.
    const turns: readonly number[] = [
      f[4] * f[8] - f[5] * f[7],
      f[5] * f[6] - f[3] * f[8],
      f[3] * f[7] - f[4] * f[6],
      f[7] * f[2] - f[8] * f[1],
      f[8] * f[0] - f[6] * f[2],
      f[6] * f[1] - f[7] * f[0],
      f[1] * f[5] - f[2] * f[4],
      f[2] * f[3] - f[0] * f[5],
      f[0] * f[4] - f[1] * f[3],
    ];
    const size: number = f[0] * turns[0] + f[1] * turns[1] + f[2] * turns[2];
    const moves: Float64Array = new Float64Array(24);
    for (let corner: number = 0; corner < 4; ++corner)
      for (let axis: number = 0; axis < 3; ++axis)
        for (let k: number = 0; k < 3; ++k) {
          if (long > 0)
            moves[3 * corner +
            axis] += (f[3 * axis +
            k] *
            own[3 * corner +
            k]) / long;
          moves[12 +
            3 * corner +
            axis] +=
            turns[3 * axis +
            k] * own[3 * corner +
            k];
        }
    const misses: Float64Array = Float64Array.of(long, size - 1 - open);
    if (lag > 0)
      for (let row: number = 0; row < 2; ++row)
      misses[row] += lag * readDrift(sweep, points, moves, row);
    const give: number = 1 / (rigidity * sizes[cell]);
    [, forces[cell]] = moveRows(sweep, points, moves, misses, Float64Array.of(give, 0, 0, open * give), lag);
  }
  return forces;
}
