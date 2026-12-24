import { AutoMovieGeometryShortestPathOperations } from "@automovie/geometry";

import type { ISoftTetherEdge } from "./ISoftTetherEdge";

type IShortestPathEntry = AutoMovieGeometryShortestPathOperations.IShortestPathEntry;
const searchShortestPaths = AutoMovieGeometryShortestPathOperations.searchShortestPaths;

/**
 * Find each particle's nearest held root on the rest chart, after stitching. As
 * in Jolt's CalculateClosestKinematic, ties keep the first path found.
 */
export function shortestSoftTethers(
  edges: readonly (readonly ISoftTetherEdge[])[],
  held: (particle: number) => boolean,
): { root: Int32Array; distance: Float64Array } {
  const count: number = edges.length;
  const root: Int32Array<ArrayBuffer> = new Int32Array(count).fill(-1);
  const sources: IShortestPathEntry[] = [];
  for (let particle: number = 0; particle < count; ++particle)
    if (held(particle)) {
      root[particle] = particle;
      sources.push({ node: particle, distance: 0 });
    }
  const distance: Float64Array = searchShortestPaths({
    count,
    sources,
    edges: (
      particle: number,
      offer: (other: number, length: number) => void,
    ): void => {
      for (const { other, rest } of edges[particle]!) offer(other, rest);
    },
    reached: (particle: number, from: number): void => {
      root[particle] = root[from]!;
    },
  });
  return { root, distance };
}
