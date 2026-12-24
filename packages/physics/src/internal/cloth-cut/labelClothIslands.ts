import { AutoMovieGeometryDisjointSetOperations as Sets } from "@automovie/geometry";
import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import { listGarmentTies } from "../garment-newton/listGarmentTies";

/**
 * Name the piece of cloth that each particle belongs to, by its first particle. Pieces that
 * stitches or shut closures hold together are one.
 */
export function labelClothIslands(
  topology: IAutoMovieGarmentTopology,
  fastened?: readonly string[],
): readonly number[] {
  const { indices, particles, masses } = topology;
  const links: [number, number][] = listGarmentTies(topology, fastened);
  for (let i: number = 0; i < indices.length; i += 3) {
    links.push([particles[indices[i]!]!, particles[indices[i + 1]!]!]);
    links.push([particles[indices[i]!]!, particles[indices[i + 2]!]!]);
  }
  return Sets.labelDisjointSet(masses.length, links);
}
