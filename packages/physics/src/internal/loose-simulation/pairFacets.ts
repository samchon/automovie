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
  let maxPoint: number = 0;
  for (let i: number = 0; i < facets.length; ++i) {
    const pts = facets[i]!.points;
    if (pts[0]! > maxPoint) maxPoint = pts[0]!;
    if (pts[1]! > maxPoint) maxPoint = pts[1]!;
    if (pts[2]! > maxPoint) maxPoint = pts[2]!;
  }
  const stride: number = maxPoint + 1;
  const beside: Map<number, (readonly [facet: number, corner: number, from: number])[]> = new Map();
  function keyOf({ points }: ILooseFacet, corner: number): number {
    const a: number = points[corner]!;
    const b: number = points[(corner + 1) % 3]!;
    return a < b ? a * stride + b : b * stride + a;
  }
  for (const [facet, one] of facets.entries()) {
    if (one.area === 0) continue;
    for (let corner: number = 0; corner < 3; ++corner) {
      const key: number = keyOf(one, corner);
      let own = beside.get(key);
      if (own === undefined) {
        own = [];
        beside.set(key, own);
      }
      own.push([facet, corner, one.points[corner]!]);
    }
  }
  return facets.flatMap((one, facet) => [0, 1, 2].map((
    corner,
  ): readonly ILooseMate[] => (one.area === 0 ? [] : beside.get(keyOf(one, corner))!
    .filter(([other, start]) => other !== facet && facets[other]!.points[(start + 2) % 3] !== one.points[(corner + 2) % 3])
    .map(([other, start, from]) => ({ facet: other, corner: start, against: from === one.points[corner] })))));
}
