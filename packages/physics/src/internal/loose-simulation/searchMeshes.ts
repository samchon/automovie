import type { ICloseCollector } from "./ICloseCollector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseWatch } from "./ILooseWatch";
import { visitMeshPairs } from "./visitMeshPairs";

/**
 * Record the pairs that can meet before a point moves farther than `slack` metres.
 *
 * The first close pass can consume the nearest features during the search.
 *
 * @reference Verlet, Computer experiments on classical fluids I, Physical Review 159, 1967.
 */
export function searchMeshes(
  one: Pick<ILooseCase, "meshes" | "matters" | "owners" | "cords" | "radii" | "work">,
  span: Pick<ILooseMeshSpan, "crosses"> & Partial<Pick<ILooseMeshSpan, "searchCache">>,
  places: Float64Array,
  slack: number,
  firstClose?: ICloseCollector,
): Omit<ILooseWatch, "room"> {
  one.work?.debit("traversed", 2 * places.byteLength);
  const snapshot: Float64Array = places.slice();
  const corners: number[] = [];
  const edges: number[] = [];
  const bounds: boolean = slack > 0 && span.crosses.size > 0;
  const cornerGaps: number[] | undefined = bounds ? [] : undefined;
  const edgeGaps: number[] | undefined = bounds ? [] : undefined;
  const apart: ILooseWatch["apart"] = bounds ? firstClose?.record(places) : undefined;
  visitMeshPairs(one, span, places, slack, firstClose, {
    corners, edges, cornerGaps, edgeGaps,
  });
  return {
    places: snapshot,
    slack,
    corners: Uint32Array.from(corners),
    edges: Uint32Array.from(edges),
    ...(apart && apart.words.length > 0 ? { apart } : {}),
    ...(cornerGaps && edgeGaps ? {
      cornerGaps: Float64Array.from(cornerGaps),
      edgeGaps: Float64Array.from(edgeGaps),
    } : {}),
  };
}
