import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseFold } from "./ILooseFold";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseSweep } from "./ILooseSweep";
import type { IPreparedSheetBend } from "./IPreparedSheetBend";
import { foldMoves } from "./foldMoves";
import { moveRows } from "./moveRows";
import { readDrift } from "./readDrift";
import { readFoldOpening } from "./readFoldOpening";

/**
 * Bring each triangle of a sheet to its curvature: along the thread, mixed and across it, all three together.
 *
 * The energy of an even bend is half of the resistance times the area times the sum of the squares of the
 * curvatures, in which the mixed one counts twice.
 *
 * @param shape The sheet at its present rest shape.
 * @param cells The triangles in the order in which they are solved.
 * @param bends The point order and corner offsets of the current rest shape.
 */
export function bendSheet(
  sweep: ILooseSweep,
  { fabrics }: Pick<ILooseMeshes.ISheet, "fabrics">,
  { first, areas, folds, curvatures }: ILooseSheet,
  cells: readonly number[],
  bends: readonly (IPreparedSheetBend | null)[],
): void {
  sweep.workspace?.doubles(12 + 3 + 9 + 54);
  const turns: Float64Array = new Float64Array(12);
  const misses: Float64Array = new Float64Array(3);
  const gives: Float64Array = new Float64Array(9);
  let moves: Float64Array = new Float64Array(54);
  for (const cell of cells) {
    sweep.workspace?.work.debit("operations");
    const prepared: IPreparedSheetBend | null = bends[cell];
    if (prepared === null) continue;
    const { points, seats }: IPreparedSheetBend = prepared;
    const { bend, retardation }: ILooseFabric = fabrics[cell];
    /** Share by which its stress runs ahead of its strain. */
    const lag: number = retardation / sweep.length;
    const shares: readonly ILooseSheet.ICurvature[] = curvatures[cell];
    let next: number = 0;
    const wide: number = 3 * points.length;
    if (moves.length < 3 * wide) {
      sweep.workspace?.doubles(3 * wide);
      moves = new Float64Array(3 * wide);
    } else moves.fill(0, 0, 3 * wide);
    misses.fill(0);
    for (const { fold, xx, xy, yy } of shares) {
      sweep.workspace?.work.debit("operations");
      const { points: own, angle }: ILooseFold = folds[fold];
      const opening: number = readFoldOpening(
        foldMoves(
          sweep.places,
          first + own[0],
          first + own[1],
          first + own[2],
          first + own[3],
          turns,
        ),
        angle,
      );
      misses[0] += xx * opening;
      misses[1] += xy * opening;
      misses[2] += yy * opening;
      for (let corner: number = 0; corner < 4; ++corner) {
        const seat: number = seats[next++]!;
        for (let axis: number = 0; axis < 3; ++axis) {
          const turn: number = turns[3 * corner + axis];
          moves[seat + axis] += xx * turn;
          moves[wide + seat + axis] += xy * turn;
          moves[2 * wide + seat + axis] += yy * turn;
        }
      }
    }
    if (lag > 0)
      for (let row: number = 0; row < 3; ++row)
        misses[row] += lag * readDrift(sweep, points, moves, row);
    const give: number = 1 / (bend * areas[cell]);
    gives[0] = give;
    gives[4] = give / 2;
    gives[8] = give;
    moveRows(sweep, points, moves, misses, gives, lag);
  }
}
