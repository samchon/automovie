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
      const size: number = Math.sqrt(flat[0] * flat[0] + flat[1] * flat[1] + flat[2] * flat[2]);
      // Detect overflow of the squared length of the projected thread.
      return size > 0 && size < Infinity
        ? [flat[0] / size, flat[1] / size, flat[2] / size]
        : null;
    },
  );
  if (found.every((thread) => thread !== null)) return found;
  const queue: number[] = [];
  for (let facet: number = 0; facet < facets.length; ++facet)
    if (found[facet] && facets[facet].area > 0) queue.push(facet);
  function spread(): void {
    for (let head: number = 0; head < queue.length; ++head) {
      const next: number = queue[head];
      const thread: AutoMovieVector3Tuple = found[next]!;
      for (let corner: number = 0; corner < 3; ++corner) {
        const beside: readonly ILooseMate[] = mates[3 * next + corner];
        if (!beside.some(({ facet }) => !found[facet])) continue;
        const { way, inward } = readSide(facets[next], corner);
        const [along, aside]: readonly number[] = [way, inward].map(
          (axis) => axis[0] * thread[0] + axis[1] * thread[1] + axis[2] * thread[2],
        );
        for (const { facet, corner: start, against } of beside) {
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
    queue.length = 0;
  }
  spread();
  // No thread can pass between separate pieces. Choose each piece's first side in one walk,
  // breaking equal angles by the order of the triangles, then that of their corners.
  const seen = new Uint8Array(facets.length);
  for (let first: number = 0; first < facets.length; ++first) {
    if (found[first]) continue;
    queue.push(first);
    seen[first] = 1;
    let best: { readonly facet: number; readonly way: AutoMovieVector3Tuple; readonly cosine: number } | null = null;
    for (let head: number = 0; head < queue.length; ++head) {
      const facet: number = queue[head];
      const ways = [0, 1, 2].map(
        (corner) => readSide(facets[facet], corner).way,
      );
      for (let corner: number = 0; corner < 3; ++corner) {
        const here = ways[corner], before = ways[(corner + 2) % 3];
        const cosine: number = Math.abs(
          here[0] * before[0] + here[1] * before[1] + here[2] * before[2],
        );
        if (
          !best ||
          cosine < best.cosine ||
          (cosine === best.cosine &&
          facet < best.facet)
        )
          best = { facet, way: here, cosine };
        for (const { facet: other } of mates[3 * facet + corner]) {
          if (seen[other] || found[other]) continue;
          seen[other] = 1;
          queue.push(other);
        }
      }
    }
    const { facet, way } = best!;
    found[facet] = way;
    queue.length = 0;
    queue.push(facet);
    spread();
  }
  return found.map((thread) => thread!);
}
