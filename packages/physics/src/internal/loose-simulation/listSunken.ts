import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILoosePierced } from "./ILoosePierced";
import { boundPoints } from "./boundPoints";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { sizeCell } from "./sizeCell";

/**
 * List which points of one part lie inside the volume of another. A point on a side between two cells counts once.
 *
 * @param crosses The two parts that are asked for.
 */
export function listSunken(
  { meshes, matters }: Pick<ILooseCase, "meshes" | "matters">,
  crosses: ReadonlyMap<number, ILooseCross>,
  places: Float64Array,
): readonly ISunken[] {
  const found: ISunken[] = [];
  for (const { matter, volume: { first, mesh: { cells } } } of meshes!.volumes) {
    const own: readonly ILooseCross[] = [...crosses.values()].filter(
      (cross) => cross.first !== cross.second && (cross.first === matter || cross.second === matter),
    );
    if (own.length === 0) continue;
    const corners: readonly (readonly number[])[] = Array.from(
      { length: cells.length / 4 },
      (_, cell) =>
        Array.from(
          cells.subarray(4 * cell, 4 * cell + 4),
          (point) => first + point,
        ),
    );
    const around: Float64Array = boundPoints(
      [places],
      corners,
      corners.map(() => 0),
    );
    const tree: IBoxTree = buildBoxTree(around);
    for (const cross of own) {
      const { first: from, count } = matters[cross.first === matter
        ? cross.second
        : cross.first];
      const points: readonly number[] = Array.from(
        { length: count },
        (_, point) => from + point,
      );
      const spots: Float64Array = boundPoints(
        [places],
        points.map((point) => [point]),
        points.map(() => 0),
      );
      for (const [at, point] of points.entries())
        for (const cell of findBoxes(tree, around, spots, at)) {
          const [a, b, c, d]: readonly number[] = corners[cell];
          const whole: number = sizeCell(places, a, b, c, d);
          const shares: readonly number[] = [
            sizeCell(places, point, b, c, d), sizeCell(places, a, point, c, d), sizeCell(places, a, b, point, d), sizeCell(places, a, b, c, point),
          ].map((value) => value / whole);
          if (whole === 0 || shares.some((share) => share < 0)) continue;
          found.push({
            cross,
            points: [point, a, b, c, d],
            shares: [1, ...shares.map((share) => -share)],
          });
          break;
        }
    }
  }
  return found;
}

/** A point of one part inside a tetrahedron of another: the point, then the four corners. */
type ISunken = Pick<ILoosePierced, "cross" | "points" | "shares">;
