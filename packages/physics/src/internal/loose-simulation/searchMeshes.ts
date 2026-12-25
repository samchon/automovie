import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseWatch } from "./ILooseWatch";
import { boundPoints } from "./boundPoints";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { nearestOnFacet } from "./nearestOnFacet";
import { nearestShares } from "./nearestShares";

/**
 * Search what of sheets, volumes and cords may meet while no point goes farther than some metres.
 *
 * Two cords are met elsewhere, and parts with a common point never. Boxes find what may be near, and its distance
 * tells whether it is, so that each step reads only that.
 *
 * @param slack Those metres.
 * @reference Verlet, Computer experiments on classical fluids I, Physical Review 159, 1967: a list of what is near
 *   that serves for several steps.
 */
export function searchMeshes(
  { meshes, matters, owners, cords, radii }: Pick<ILooseCase, "meshes" | "matters" | "owners" | "cords" | "radii">,
  { crosses }: Pick<ILooseMeshSpan, "crosses">,
  places: Float64Array,
  slack: number,
): Omit<ILooseWatch, "room"> {
  const { facets, edges, points } = meshes!;
  const found: Omit<ILooseWatch, "room"> = {
    places: places.slice(),
    slack,
    corners: new Uint32Array(0),
    edges: new Uint32Array(0),
  };
  if (crosses.size === 0) return found;
  const [sides, lines]: readonly (readonly Uint32Array[])[] = [
    Array.from({ length: facets.length / 3 }, (_, facet) =>
      facets.subarray(3 * facet, 3 * facet + 3),
    ),
    Array.from({ length: edges.length / 2 }, (_, edge) =>
      edges.subarray(2 * edge, 2 * edge + 2),
    ),
  ];
  function widthOf(own: Uint32Array): number {
    return own.reduce((most, point) => Math.max(most, radii[point]), 0) + slack;
  }
  function meets(a: number, b: number): boolean {
    const first: number = Math.min(owners[a], owners[b]);
    const second: number = Math.max(owners[a], owners[b]);
    return second >= cords.length &&
      crosses.has(first * matters.length + second);
  }
  const shares: Float64Array = new Float64Array(3);
  const wide: readonly number[] = sides.map(widthOf);
  const around: Float64Array = boundPoints([places], sides, wide);
  const spots: Float64Array = boundPoints(
    [places],
    [...points].map((point) => [point]),
    [...points].map((point) => radii[point] + slack),
  );
  const tree: IBoxTree = buildBoxTree(around);
  const corners: number[] = [];
  for (const [at, point] of points.entries())
    for (const facet of findBoxes(tree, around, spots, at)) {
      if (
        facets[3 * facet] === point ||
        facets[3 * facet + 1] === point ||
        facets[3 * facet + 2] === point ||
        !meets(point, facets[3 * facet])
      )
        continue;
      const reach: number = radii[point] + slack + wide[facet];
      if (nearestOnFacet(places, point, facets, facet, shares) <= reach * reach)
        corners.push(point, facet);
    }
  const long: readonly number[] = lines.map(widthOf);
  const along: Float64Array = boundPoints([places], lines, long);
  const rows: IBoxTree = buildBoxTree(along);
  const pairs: number[] = [];
  for (let edge: number = 0; edge < lines.length; ++edge) {
    const a: number = edges[2 * edge];
    const b: number = edges[2 * edge + 1];
    for (const other of findBoxes(rows, along, along, edge, edge + 1)) {
      const c: number = edges[2 * other];
      const d: number = edges[2 * other + 1];
      if (a === c || a === d || b === c || b === d || !meets(a, c)) continue;
      const reach: number = long[edge] + long[other];
      // An edge without a length tells no distance now and may tell one later.
      if (!(nearestShares(places, a, b, c, d, shares) > reach * reach))
        pairs.push(edge, other);
    }
  }
  return {
    ...found,
    corners: Uint32Array.from(corners),
    edges: Uint32Array.from(pairs),
  };
}
