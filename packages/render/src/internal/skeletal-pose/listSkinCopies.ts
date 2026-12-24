import type * as THREE from "three";

import type { ISkinCopies } from "./ISkinCopies";

/**
 * List the drawn copies of each vertex of a mesh across its pieces, with those that the
 * pieces have twice at their seams.
 *
 * @param vertices How many vertices the mesh has.
 */
export function listSkinCopies(
  vertices: number,
  pieces: readonly THREE.BufferGeometry[],
): ISkinCopies {
  const starts: number[] = [];
  let count: number = 0;
  for (const geometry of pieces) {
    starts.push(count);
    count += geometry.getAttribute("position").count;
  }
  const first: Int32Array = new Int32Array(vertices).fill(-1);
  const next: Int32Array = new Int32Array(count);
  const piece: Int32Array = new Int32Array(count);
  pieces.forEach((geometry, number): void => {
    const sources: Int32Array | undefined = geometry.userData.automovieSourceVertices;
    const size: number = geometry.getAttribute("position").count;
    for (let i: number = 0; i < size; ++i) {
      const vertex: number = sources?.[i] ?? i;
      const at: number = starts[number]! + i;
      next[at] = first[vertex]!;
      first[vertex] = at;
      piece[at] = number;
    }
  });
  return { first, next, piece, starts };
}
