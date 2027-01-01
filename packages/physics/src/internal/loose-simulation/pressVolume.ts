import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseVolume } from "./ILooseVolume";
import { deformCell } from "./deformCell";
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
 * @param kept Gradients at the shape each tetrahedron keeps.
 * @param cells The tetrahedra in the order in which they are solved.
 * @param lag Share by which its stress runs ahead of its strain.
 * @returns What each tetrahedron gave for its size, newton metres.
 * @reference Macklin and Müller, A constraint-based formulation of stable Neo-Hookean materials, MIG 2021.
 */
export function pressVolume(
  sweep: ILooseSweep,
  { first, volume: { stiffness, contraction }, mesh: { cells: corners }, sizes }: ILooseVolume,
  kept: (cell: number) => Float64Array,
  cells: readonly number[],
  lag: number,
): Float64Array {
  const rigidity: number = stiffness / (2 * (1 + contraction));
  const open: number = 1 - 2 * contraction;
  sweep.workspace?.doubles(sizes.length + 9 + 9 + 24 + 2 + 4);
  const forces: Float64Array = new Float64Array(sizes.length);
  const points: number[] = [0, 0, 0, 0];
  const f: Float64Array = new Float64Array(9);
  const turns: Float64Array = new Float64Array(9);
  const moves: Float64Array = new Float64Array(24);
  const misses: Float64Array = new Float64Array(2);
  const gives: Float64Array = new Float64Array(4);
  let pivots: Float64Array | undefined;
  // Only the returned pressures and shared gradients outlive this pass.
  // Release the two pivots before later mesh work reaches its peak.
  let release: (() => void) | undefined;
  try {
    for (let c: number = 0; c < cells.length; ++c) {
      const cell: number = cells[c]!;
      const cellSize: number = sizes[cell]!;
      if (cellSize <= 0) continue;
      sweep.workspace?.work.debit("operations", 2);
      const c4: number = 4 * cell;
      points[0] = first + corners[c4]!;
      points[1] = first + corners[c4 + 1]!;
      points[2] = first + corners[c4 + 2]!;
      points[3] = first + corners[c4 + 3]!;
      const own: Float64Array = kept(cell);
      deformCell(sweep.places, own, 0, points, f);
      const f0: number = f[0]!;
      const f1: number = f[1]!;
      const f2: number = f[2]!;
      const f3: number = f[3]!;
      const f4: number = f[4]!;
      const f5: number = f[5]!;
      const f6: number = f[6]!;
      const f7: number = f[7]!;
      const f8: number = f[8]!;
      const long: number = Math.sqrt(
        f0 * f0 + f1 * f1 + f2 * f2 +
        f3 * f3 + f4 * f4 + f5 * f5 +
        f6 * f6 + f7 * f7 + f8 * f8,
      );
      // How the size grows with each number of the change.
      turns[0] = f4 * f8 - f5 * f7;
      turns[1] = f5 * f6 - f3 * f8;
      turns[2] = f3 * f7 - f4 * f6;
      turns[3] = f7 * f2 - f8 * f1;
      turns[4] = f8 * f0 - f6 * f2;
      turns[5] = f6 * f1 - f7 * f0;
      turns[6] = f1 * f5 - f2 * f4;
      turns[7] = f2 * f3 - f0 * f5;
      turns[8] = f0 * f4 - f1 * f3;
      const size: number = f0 * turns[0]! + f1 * turns[1]! + f2 * turns[2]!;
      moves.fill(0);
      const invLong: number = long > 0 ? 1 / long : 0;
      for (let corner: number = 0; corner < 4; ++corner) {
        const o0: number = own[3 * corner]!;
        const o1: number = own[3 * corner + 1]!;
        const o2: number = own[3 * corner + 2]!;
        const mAt: number = 3 * corner;
        if (invLong > 0) {
          moves[mAt] = (f0 * o0 + f1 * o1 + f2 * o2) * invLong;
          moves[mAt + 1] = (f3 * o0 + f4 * o1 + f5 * o2) * invLong;
          moves[mAt + 2] = (f6 * o0 + f7 * o1 + f8 * o2) * invLong;
        }
        moves[12 + mAt] = turns[0]! * o0 + turns[1]! * o1 + turns[2]! * o2;
        moves[13 + mAt] = turns[3]! * o0 + turns[4]! * o1 + turns[5]! * o2;
        moves[14 + mAt] = turns[6]! * o0 + turns[7]! * o1 + turns[8]! * o2;
      }
      misses[0] = long;
      misses[1] = size - 1 - open;
      if (lag > 0) {
        misses[0] += lag * readDrift(sweep, points, moves, 0);
        misses[1] += lag * readDrift(sweep, points, moves, 1);
      }
      const give: number = 1 / (rigidity * cellSize);
      if (!pivots) {
        release = sweep.workspace?.work.reserve(2 * Float64Array.BYTES_PER_ELEMENT);
        pivots = new Float64Array(2);
      }
      gives[0] = give;
      gives[1] = 0;
      gives[3] = open * give;
      forces[cell] = moveRows(sweep, points, moves, misses, gives, lag, undefined, pivots)[1]!;
    }
    return forces;
  } finally {
    release?.();
  }
}
