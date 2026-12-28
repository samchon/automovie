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
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    const stack: number = plies ? (plies[a]! + plies[b]! + plies[c]!) / 3 : 1;
    const share: number = (stack * planarCross(flat[a]!, flat[b]!, flat[c]!)) / 6;
    areas[a]! += share;
    areas[b]! += share;
    areas[c]! += share;
  }
  return areas;
}
