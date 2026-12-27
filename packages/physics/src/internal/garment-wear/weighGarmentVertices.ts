import { AutoMovieGeometryPlanarIntersectionOperations } from "@automovie/geometry";
import type { IAutoMovieGarmentTopology } from "@automovie/interface";

const planarCross = AutoMovieGeometryPlanarIntersectionOperations.planarCross;

/**
 * Read how much cloth belongs to each draw vertex, a third of every triangle at it.
 *
 * @returns Square metres per draw vertex, each ply counted.
 */
export function weighGarmentVertices(
  { flat, indices, plies }: Pick<IAutoMovieGarmentTopology, "flat" | "indices" | "plies">,
): Float64Array {
  const areas: Float64Array = new Float64Array(flat.length);
  for (let i: number = 0; i < indices.length; i += 3) {
    const corners: readonly number[] = indices.slice(i, i + 3);
    const stack: number = plies
      ? corners.reduce((sum, draw) => sum + plies[draw]!, 0) / 3
      : 1;
    const share: number = (stack *
      planarCross(flat[corners[0]!]!, flat[corners[1]!]!, flat[corners[2]!]!)) /
      6;
    for (const draw of corners) areas[draw]! += share;
  }
  return areas;
}
