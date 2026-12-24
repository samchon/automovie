import type { ILooseCut } from "./ILooseCut";
import type { ILooseMesh } from "./ILooseMesh";
import type { IMeshChange } from "./IMeshChange";
import type { IMeshDivision } from "./IMeshDivision";
import { placeCuts } from "./placeCuts";
import { startDivision } from "./startDivision";

/**
 * Lay straight cuts into a mesh as sides, without parting it.
 *
 * @param rest Rest places of the points of the rig.
 * @param cuts Their cells are those of the given mesh.
 * @param spots Further places that become points.
 * @returns The change, and the point of each of these places.
 */
export function divideMesh(
  mesh: ILooseMesh,
  rest: Float64Array,
  cuts: readonly ILooseCut[],
  spots: readonly ILooseCut.ISpot[],
): IMeshChange & { readonly made: readonly number[] } {
  const division: IMeshDivision = startDivision(mesh, rest);
  const made: readonly number[] = placeCuts(division, cuts, spots);
  return { ...division.finish(), made };
}
