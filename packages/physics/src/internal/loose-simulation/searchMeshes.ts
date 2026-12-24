import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseWatch } from "./ILooseWatch";
import { boundPoints } from "./boundPoints";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";

/**
 * Search what of sheets, volumes and cords may meet while no point goes farther than some metres.
 *
 * Two cords are met elsewhere, and parts with a common point never.
 *
 * @param slack Those metres.
 * @reference Verlet, Computer experiments on classical fluids I, Physical Review 159, 1967: a list of what is near
 *   that serves for several steps.
 */
export function searchMeshes(
  { meshes, matters, owners, cords, radii }: ILooseCase,
  { crosses }: ILooseMeshSpan,
  places: Float64Array,
  slack: number,
): Omit<ILooseWatch, "room"> {
  const { facets, edges, points } = meshes!;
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
    const [first, second]: [number, number] = [
      Math.min(owners[a], owners[b]),
      Math.max(owners[a], owners[b]),
    ];
    return second >= cords.length &&
      crosses.has(first * matters.length + second);
  }
  const found: Omit<ILooseWatch, "room"> = {
    places: places.slice(),
    slack,
    corners: new Uint32Array(0),
    edges: new Uint32Array(0),
  };
  if (crosses.size === 0) return found;
  const around: Float64Array = boundPoints([places], sides, sides.map(widthOf));
  const spots: Float64Array = boundPoints(
    [places],
    [...points].map((point) => [point]),
    [...points].map((point) => radii[point] + slack),
  );
  const tree: IBoxTree = buildBoxTree(around);
  const corners: number[] = [];
  for (const [at, point] of points.entries())
    for (const facet of findBoxes(tree, around, spots, at))
      if (
      !sides[facet].includes(point) &&
      meets(point, sides[facet][0])
    )
      corners.push(point, facet);
  const along: Float64Array = boundPoints([places], lines, lines.map(widthOf));
  const rows: IBoxTree = buildBoxTree(along);
  const pairs: number[] = [];
  for (const [edge, [a, b]] of lines.entries())
    for (const other of findBoxes(rows, along, along, edge, edge + 1))
      if (
      !lines[other].includes(a) &&
      !lines[other].includes(b) &&
      meets(a, lines[other][0])
    )
      pairs.push(edge, other);
  return {
    ...found,
    corners: Uint32Array.from(corners),
    edges: Uint32Array.from(pairs),
  };
}
