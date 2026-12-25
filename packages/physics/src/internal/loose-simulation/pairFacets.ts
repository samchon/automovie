import type { ILooseFacet } from "./ILooseFacet";
import type { ILooseMate } from "./ILooseMate";

/**
 * List the triangles that share each side of each triangle, three lists for each of them.
 *
 * Where more than two meet, each has all others. A triangle without an area has none, and two that
 * lie on the same three points do not count as neighbours.
 */
export function pairFacets(
  facets: readonly ILooseFacet[],
): readonly (readonly ILooseMate[])[] {
  const beside: Map<string, (readonly [facet: number, corner: number, from: number])[]> = new Map();
  function keyOf({ points }: ILooseFacet, corner: number): string {
    const [a, b]: [number, number] = [points[corner], points[(corner + 1) % 3]];
    return `${Math.min(a, b)}/${Math.max(a, b)}`;
  }
  for (const [facet, one] of facets.entries()) {
    if (one.area === 0) continue;
    for (let corner: number = 0; corner < 3; ++corner) {
      const key: string = keyOf(one, corner);
      const own = beside.get(key) ?? [];
      own.push([facet, corner, one.points[corner]]);
      beside.set(key, own);
    }
  }
  return facets.flatMap((one, facet) => [0, 1, 2].map((
    corner,
  ): readonly ILooseMate[] => (one.area === 0 ? [] : beside.get(keyOf(one, corner))!
    .filter(([other, start]) => other !== facet && facets[other].points[(start + 2) % 3] !== one.points[(corner + 2) % 3])
    .map(([other, start, from]) => ({ facet: other, corner: start, against: from === one.points[corner] })))));
}
