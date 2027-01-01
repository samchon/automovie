import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseWatch } from "./ILooseWatch";
import { visitMeshPairs } from "./visitMeshPairs";

/**
 * Search anew only the matters whose groups moved too far, and keep the pairs of the others.
 *
 * No pair joins two groups, so the pairs of a group stay whole when another is searched again. Both lists are in
 * the order of a search, and so is what is made of them.
 *
 * @param known The search so far. It is not written.
 * @param places Where all points are now.
 * @param stale For each matter whether it is searched again. Matters of one group agree.
 */
export function refreshWatch(
  one: Pick<ILooseCase, "meshes" | "matters" | "owners" | "cords" | "radii" | "work">,
  span: Pick<ILooseMeshSpan, "crosses" | "searchCache">,
  known: ILooseWatch,
  places: Float64Array,
  stale: readonly boolean[],
): ILooseWatch {
  const { owners, work } = one;
  const { points, edges: lines } = one.meshes!;
  const corners: number[] = [];
  const edges: number[] = [];
  const cornerGaps: number[] | undefined = known.cornerGaps ? [] : undefined;
  const edgeGaps: number[] | undefined = known.edgeGaps ? [] : undefined;
  // An isolated matter needs only its snapshot renewed. It has no
  // partner trees to refit or pairs to add to the retained lists.
  const active = stale.map((renew, matter) => renew && (span.searchCache.asks?.[matter] ?? true));
  if (active.includes(true))
    visitMeshPairs(one, span, places, known.slack, undefined, { corners, edges, cornerGaps, edgeGaps }, active);

  work?.debit("traversed", 2 * places.byteLength);
  const snapshot: Float64Array = known.places.slice();
  const mixed: number[] = [];
  const mixedGaps: number[] | undefined = cornerGaps ? [] : undefined;
  let old: number = 0;
  let fresh: number = 0;
  work?.debit("operations", points.length + (known.corners.length + known.edges.length) / 2);
  for (let at: number = 0; at < points.length; ++at) {
    const point: number = points[at]!;
    const renewed: boolean = stale[owners[point]!]!;
    if (renewed) {
      for (let k: number = 3 * point; k < 3 * point + 3; ++k) snapshot[k] = places[k]!;
      for (; corners[fresh] === point; fresh += 2) {
        mixed.push(point, corners[fresh + 1]!);
        mixedGaps?.push(cornerGaps![fresh / 2]!);
      }
    }
    for (; known.corners[old] === point; old += 2) {
      if (renewed) continue;
      mixed.push(point, known.corners[old + 1]!);
      mixedGaps?.push(known.cornerGaps![old / 2]!);
    }
  }

  /** The matter at whose turn a search lists two edges. */
  const turnOf = (list: ArrayLike<number>, at: number): number =>
    Math.min(owners[lines[2 * list[at]!]!]!, owners[lines[2 * list[at + 1]!]!]!);
  const joined: number[] = [];
  const joinedGaps: number[] | undefined = edgeGaps ? [] : undefined;
  for (old = 0, fresh = 0;;) {
    while (old < known.edges.length && stale[turnOf(known.edges, old)]) old += 2;
    const before: number = old < known.edges.length ? turnOf(known.edges, old) : Infinity;
    const after: number = fresh < edges.length ? turnOf(edges, fresh) : Infinity;
    if (before === Infinity && after === Infinity) break;
    if (before < after) {
      joined.push(known.edges[old]!, known.edges[old + 1]!);
      joinedGaps?.push(known.edgeGaps![old / 2]!);
      old += 2;
    } else {
      joined.push(edges[fresh]!, edges[fresh + 1]!);
      joinedGaps?.push(edgeGaps![fresh / 2]!);
      fresh += 2;
    }
  }

  return {
    places: snapshot,
    slack: known.slack,
    corners: Uint32Array.from(mixed),
    edges: Uint32Array.from(joined),
    ...(mixedGaps && joinedGaps ? {
      cornerGaps: Float64Array.from(mixedGaps),
      edgeGaps: Float64Array.from(joinedGaps),
    } : {}),
    room: known.room,
  };
}
