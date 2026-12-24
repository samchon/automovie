import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseSweep } from "./ILooseSweep";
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
 */
export function bendSheet(
  sweep: ILooseSweep,
  { fabrics }: Pick<ILooseMeshes.ISheet, "fabrics">,
  { first, areas, folds, curvatures }: ILooseSheet,
  cells: readonly number[],
): void {
  for (const cell of cells) {
    const { bend, retardation } = fabrics[cell];
    /** Share by which its stress runs ahead of its strain. */
    const lag: number = retardation / sweep.length;
    const shares = curvatures[cell];
    if (shares.length === 0 || !(bend > 0) || areas[cell] === 0) continue;
    const points: number[] = [];
    /** For each fold the place of its four points among these. */
    const seats: readonly (readonly number[])[] = shares.map(({ fold }) =>
      folds[fold].points.map((point) => {
        const known: number = points.indexOf(first + point);
        return known < 0 ? points.push(first + point) - 1 : known;
      }),
    );
    const moves: Float64Array = new Float64Array(9 * points.length);
    const misses: Float64Array = new Float64Array(3);
    for (const [k, { fold, xx, xy, yy }] of shares.entries()) {
      const { angle, moves: own } = foldMoves(
        sweep.places,
        folds[fold].points.map((point) => first + point),
      );
      for (const [row, share] of [xx, xy, yy].entries()) {
        misses[row] += share * readFoldOpening(angle, folds[fold].angle);
        for (let at: number = 0; at < 12; ++at)
          moves[3 * (points.length * row +
          seats[k][Math.floor(at / 3)]) +
          (at %
          3)] += share * own[at];
      }
    }
    if (lag > 0)
      for (let row: number = 0; row < 3; ++row)
      misses[row] += lag * readDrift(sweep, points, moves, row);
    const give: number = 1 / (bend * areas[cell]);
    moveRows(
      sweep,
      points,
      moves,
      misses,
      Float64Array.of(give, 0, 0, 0, give / 2, 0, 0, 0, give),
      lag,
    );
  }
}
