import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";

import type { ICrossedEdge } from "./ICrossedEdge";
import type { ICrossingBudget } from "./ICrossingBudget";
import type { ICrossingPart } from "./ICrossingPart";

/**
 * Find every edge of each of two surfaces that goes through the other one.
 *
 * Two surfaces that cross do so along lines, and each piece of a line ends where an edge of one
 * goes through a triangle of the other. So without such an edge they do not cross. Each edge is
 * asked with the one triangle that owns it, whose box holds it.
 *
 * @returns The crossed edges of the first and of the second one, or null when the budget ends.
 */
export function findCrossedEdges(
  first: ICrossingPart,
  second: ICrossingPart,
  budget: ICrossingBudget,
): readonly [Map<number, ICrossedEdge>, Map<number, ICrossedEdge>] | null {
  const crossed: [Map<number, ICrossedEdge>, Map<number, ICrossedEdge>] = [new Map(), new Map()];
  function cross(part: ICrossingPart, k: number, holder: ICrossingPart, l: number, side: 0 | 1): void {
    const triangle: number = 3 * part.tree.order[k]!;
    for (let i: number = triangle; i < triangle + 3; ++i) {
      const edge: number = part.owned[i]!;
      if (edge === -1) continue;
      const from: number = 3 * part.edges[2 * edge]!;
      const share: number = AutoMovieGeometrySurfaceTreeOperations.crossSegmentTriangle(
        part.positions,
        from,
        3 * part.edges[2 * edge + 1]!,
        holder.tree.corner,
        9 * l,
      );
      if (share < 0) continue;
      let held: ICrossedEdge | undefined = crossed[side].get(edge);
      if (held === undefined) crossed[side].set(edge, (held = { shares: [], turns: 0 }));
      held.shares.push(share);
      held.turns += startsBehind(part.positions, from, holder.tree.corner, 9 * l) ? 1 : -1;
    }
  }
  const complete: boolean = AutoMovieGeometrySurfaceTreeOperations.visitRayHierarchyPairs(
    first.tree,
    second.tree,
    0,
    (k: number, l: number): boolean => {
      if (--budget.left < 0) return false;
      cross(first, k, second, l, 0);
      cross(second, l, first, k, 1);
      return true;
    },
  );
  if (!complete) return null;
  for (const side of crossed)
    for (const { shares } of side.values())
      shares.sort((a: number, b: number): number => a - b);
  return crossed;
}

/** Whether a point lies behind a triangle, by the sign that tells a crossing too. */
function startsBehind(
  positions: Float64Array,
  from: number,
  corner: Float64Array,
  at: number,
): boolean {
  return (
    AutoMovieGeometryBinary64Operations.orient3d(
      corner[at]!,
      corner[at + 1]!,
      corner[at + 2]!,
      corner[at + 3]!,
      corner[at + 4]!,
      corner[at + 5]!,
      corner[at + 6]!,
      corner[at + 7]!,
      corner[at + 8]!,
      positions[from]!,
      positions[from + 1]!,
      positions[from + 2]!,
    ) > 0
  );
}
