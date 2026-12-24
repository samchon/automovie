import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometrySegmentGeometryOperations,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IGarmentDistance } from "./IGarmentDistance";

const prepareSegmentTriangleDistance = AutoMovieGeometryMeshInspectionOperations.prepareSegmentTriangleDistance;
const prepareClosestSegment = AutoMovieGeometrySegmentGeometryOperations.prepareClosestSegment;

/**
 * The closest boundary pair is a vertex-face or edge-edge pair. Checking
 * all six segments against the opposite face also catches an initial
 * through-face crossing whose endpoints and edge pairs are clear.
 */
export function garmentDistance(a: Vector[], b: Vector[]): IGarmentDistance {
  let best: IGarmentDistance = { distance: Infinity, edge: 0, edgeOn: "cloth" };
  for (const edgeOn of ["cloth", "other"] as const) {
    const edges: Vector[] = edgeOn === "cloth" ? a : b;
    const measure: ReturnType<typeof prepareSegmentTriangleDistance> =
      prepareSegmentTriangleDistance(edgeOn === "cloth" ? b : a);
    for (let edge: number = 0; edge < 3; ++edge) {
      const end: Vector = edges[(edge + 1) % 3]!;
      const distance: number = measure(
        prepareClosestSegment(edges[edge]!, end),
        end,
      );
      if (!Number.isFinite(distance) || distance < best.distance)
        best = { distance, edge, edgeOn };
      if (!Number.isFinite(distance) || distance === 0) return best;
    }
  }
  return best;
}
