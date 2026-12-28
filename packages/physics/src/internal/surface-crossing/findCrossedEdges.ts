import { AutoMovieGeometrySurfaceTreeOperations } from "@automovie/geometry";

import type { ICrossedEdge } from "./ICrossedEdge";
import type { ICrossedSurfaces } from "./ICrossedSurfaces";
import type { ICrossingBudget } from "./ICrossingBudget";
import type { ICrossingPart } from "./ICrossingPart";

/**
 * Find every edge of each of two surfaces that goes through the other one, and the line along
 * which they cross.
 *
 * Two surfaces that cross do so along lines, and each piece of a line ends where an edge of one
 * goes through a triangle of the other. So without such an edge they do not cross. Two triangles
 * meet along one piece of the line. An edge is noted with the one triangle that owns it.
 *
 * @returns Null when the budget ends.
 */
export function findCrossedEdges(
  first: ICrossingPart,
  second: ICrossingPart,
  budget: ICrossingBudget,
): ICrossedSurfaces | null {
  const edges: [Map<number, ICrossedEdge>, Map<number, ICrossedEdge>] = [new Map(), new Map()];
  let line: number = 0;
  const out: Float64Array = new Float64Array(12);
  const ends: number[] = [];
  function note(part: ICrossingPart, k: number, side: 0 | 1): void {
    const { tree, owned, indices }: ICrossingPart = part;
    const triangle: number = 3 * tree.order[k]!;
    for (let i: number = 0; i < 3; ++i) {
      const share: number = out[2 * (3 * side + i)]!;
      if (share < 0) continue;
      const from: number = 9 * k + 3 * i;
      const to: number = 9 * k + 3 * ((i + 1) % 3);
      for (let axis: number = 0; axis < 3; ++axis)
        ends.push(tree.corner[from + axis]! * (1 - share) + tree.corner[to + axis]! * share);
      const edge: number = owned[triangle + i]!;
      if (edge === -1) continue;
      let held: ICrossedEdge | undefined = edges[side].get(edge);
      if (held === undefined) edges[side].set(edge, (held = { shares: [], turns: 0 }));
      // The triangle may run through its edge from the higher vertex to the lower one.
      const along: boolean = indices[triangle + i] === part.edges[2 * edge];
      const turn: number = out[2 * (3 * side + i) + 1]!;
      held.shares.push(along ? share : 1 - share);
      held.turns += along ? turn : -turn;
    }
  }
  const complete: boolean = AutoMovieGeometrySurfaceTreeOperations.visitRayHierarchyPairs(
    first.tree,
    second.tree,
    0,
    (k: number, l: number): boolean => {
      if (--budget.left < 0) return false;
      if (
        !AutoMovieGeometrySurfaceTreeOperations.crossTriangles(
          first.tree.corner,
          9 * k,
          second.tree.corner,
          9 * l,
          out,
        )
      )
        return true;
      ends.length = 0;
      note(first, k, 0);
      note(second, l, 1);
      let farthest: number = 0;
      for (let at: number = 3; at < ends.length; at += 3) {
        const x: number = ends[at]! - ends[0]!;
        const y: number = ends[at + 1]! - ends[1]!;
        const z: number = ends[at + 2]! - ends[2]!;
        farthest = Math.max(farthest, x * x + y * y + z * z);
      }
      line += Math.sqrt(farthest);
      return true;
    },
  );
  if (!complete) return null;
  for (const side of edges)
    for (const { shares } of side.values())
      shares.sort((a: number, b: number): number => a - b);
  return { edges, line };
}
