import type { ILooseMatter } from "./ILooseMatter";
import { cornersOfSide } from "./cornersOfSide";
import { keyOfFace } from "./keyOfFace";
import { listFaces } from "./listFaces";

/**
 * List what two cells of a part share and no cut goes along yet: the points of a cord, the sides of a sheet,
 * the faces of a volume.
 *
 * @param second Cuts whose second has not come do not count.
 */
export function listShared(
  { mesh: { count, cells, parents, sides } }: Pick<ILooseMatter, "mesh">,
  second: number,
): readonly IShared[] {
  const width: number = cells.length / parents.length;
  const cut: ReadonlySet<number> = new Set(
    sides
      .filter((side) => side.second <= second)
      .map((side) => keyOfFace(cornersOfSide(side), count)),
  );
  const found: Map<number, { readonly corners: readonly number[]; readonly cells: number[] }> = new Map();
  for (let cell: number = 0; cell < parents.length; ++cell)
    for (const corners of listFaces([
      ...cells.subarray(width * cell, width * (cell + 1)),
    ])) {
      const key: number = keyOfFace(corners, count);
      if (cut.has(key)) continue;
      const own = found.get(key);
      if (own) own.cells.push(cell);
      else found.set(key, { corners, cells: [cell] });
    }
  return [...found.values()].filter((own) => own.cells.length > 1);
}

/** What some cells share. */
interface IShared {
  /** Its corners, a point of a cord twice. */
  readonly corners: readonly number[];

  /** The cells, two or more. */
  readonly cells: readonly number[];
}
