import type { ILooseCut } from "./ILooseCut";
import type { IMeshDivision } from "./IMeshDivision";
import { weighCell } from "./weighCell";

/** Share of a corner below which a place lies on the side across from it. It is rounding and no way. */
const SNAP: number = 1 / 1_073_741_824;

/**
 * Lay straight cuts through single cells into a division.
 *
 * Both ends of a cut become points: one on a side divides all cells at that side in two, and
 * one inside a triangle divides it in three. Then a side joins both, and it is noted with its
 * second. A place that is a point already makes no new one.
 *
 * @param cuts Their cells are those of the mesh with which the division began.
 * @param spots Further places that become points.
 * @returns The point of each of these places.
 */
export function placeCuts(
  division: IMeshDivision,
  cuts: readonly ILooseCut[],
  spots: readonly ILooseCut.ISpot[],
): readonly number[] {
  const { width, places, cells, from, splitLine, insert, lay, cellsOfParent, hasCellWith } = division;
  function place(spot: ILooseCut.ISpot): number {
    if ("point" in spot) return spot.point;
    let best: IFound | null = null;
    if (cellsOfParent) {
      const owned: readonly number[] = cellsOfParent(spot.cell);
      for (let i: number = 0; i < owned.length; ++i) {
        const cell: number = owned[i]!;
        const weights: readonly number[] = weighCell(places, cells[cell]!, spot.place);
        const deep: number = Math.min(...weights);
        if (!best || deep > best.deep) best = { cell, weights, deep };
      }
    } else {
      for (const [cell, corners] of cells.entries()) {
        if (from[cell] !== spot.cell) continue;
        const weights: readonly number[] = weighCell(places, corners, spot.place);
        const deep: number = Math.min(...weights);
        if (!best || deep > best.deep) best = { cell, weights, deep };
      }
    }
    const { cell, weights }: IFound = best!;
    const own: readonly number[] = weights.flatMap((weight, k) =>
      weight > SNAP ? [k] : [],
    );
    const corners: readonly number[] = own.map((k) => cells[cell][k]);
    if (own.length === 1) return corners[0];
    if (own.length === 2)
      return splitLine(
        corners[0],
        corners[1],
        weights[own[1]] / (weights[own[0]] + weights[own[1]]),
      );
    return insert(cell, weights);
  }

  for (const { from: begin, to, also, second, statement } of cuts) {
    const [a, b]: readonly number[] = [place(begin), place(to)];
    if (a === b && width > 2) continue;
    const corners: readonly number[] = also ? [a, b, also.point] : [a, b];
    // Between them a side lies unless the matter there was cut already.
    const present: boolean = hasCellWith
      ? hasCellWith(corners)
      : cells.some((own) => corners.every((corner) => own.includes(corner)));
    if (present)
      lay({ a, b, ...(also ? { c: also.point } : {}), second, statement });
  }
  return spots.map(place);
}

/** The cell in which a place lies deepest. */
interface IFound {
  readonly cell: number;
  readonly weights: readonly number[];
  readonly deep: number;
}
