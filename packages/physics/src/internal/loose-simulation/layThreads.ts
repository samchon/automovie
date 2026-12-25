import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILooseFacet } from "./ILooseFacet";
import type { ILooseMate } from "./ILooseMate";
import { readSide } from "./readSide";

/**
 * Read the unit direction of the first thread in each triangle, in the axes in which it lies.
 *
 * Where none is stated the sheet is alike in all directions, so any direction serves. Then one is
 * carried from triangle to triangle over their sides, with its angle to the side. So the rows of
 * a mesh stay rows, also around a tube and over a seam. It begins along a side of the triangle that is
 * nearest to a right angle, because such a mesh has its rows there.
 *
 * @param stated Three numbers for each triangle, or `null`.
 * @param mates Those of `pairFacets`.
 */
export function layThreads(
  facets: readonly ILooseFacet[],
  stated: readonly (AutoMovieVector3Tuple | null)[],
  mates: readonly (readonly ILooseMate[])[],
): readonly AutoMovieVector3Tuple[] {
  const found: (AutoMovieVector3Tuple | null)[] = facets.map(
    ({ normal, area }, facet) => {
      const own: AutoMovieVector3Tuple | null = stated[facet];
      if (area === 0) return [0, 0, 0];
      if (!own) return null;
      const off: number = own[0] * normal[0] + own[1] * normal[1] + own[2] * normal[2];
      const flat: AutoMovieVector3Tuple = [
        own[0] - off * normal[0],
        own[1] - off * normal[1],
        own[2] - off * normal[2],
      ];
      const size: number = Math.sqrt(flat[0] ** 2 + flat[1] ** 2 + flat[2] ** 2);
      return size > 0 && size < Infinity
        ? [flat[0] / size, flat[1] / size, flat[2] / size]
        : null;
    },
  );
  const queue: number[] = facets.flatMap(
    (_, facet) => (found[facet] && facets[facet].area > 0 ? [facet] : []),
  );
  function spread(): void {
    for (
      let next: number | undefined = queue.shift();
      next !== undefined;
      next = queue.shift()
    ) {
      const thread: AutoMovieVector3Tuple = found[next]!;
      for (let corner: number = 0; corner < 3; ++corner) {
        const { way, inward } = readSide(facets[next], corner);
        const [along, aside]: readonly number[] = [way, inward].map(
          (axis) => axis[0] * thread[0] + axis[1] * thread[1] + axis[2] * thread[2],
        );
        for (
          const { facet, corner: start, against } of
          mates[3 * next +
          corner]
        ) {
          if (found[facet]) continue;
          const beyond = readSide(facets[facet], start);
          // Into the one is out of the other, and both go along the side in opposite directions as a rule.
          const share: number = against ? along : -along;
          const [x, y, z]: readonly number[] = [0, 1, 2].map(
            (axis) => share * beyond.way[axis] - aside * beyond.inward[axis],
          );
          found[facet] = [x, y, z];
          queue.push(facet);
        }
      }
    }
  }
  spread();
  while (found.includes(null)) {
    let best: { readonly facet: number; readonly corner: number; readonly cosine: number } | null = null;
    for (const [facet, one] of facets.entries()) {
      if (found[facet]) continue;
      for (let corner: number = 0; corner < 3; ++corner) {
        const [here, before] = [
          readSide(one, corner),
          readSide(one, (corner + 2) % 3),
        ];
        const cosine: number = Math.abs(
          here.way[0] * before.way[0] + here.way[1] * before.way[1] + here.way[2] * before.way[2],
        );
        if (!best || cosine < best.cosine) best = { facet, corner, cosine };
      }
    }
    const { facet, corner } = best!;
    found[facet] = readSide(facets[facet], corner).way;
    queue.push(facet);
    spread();
  }
  return found.map((thread) => thread!);
}
