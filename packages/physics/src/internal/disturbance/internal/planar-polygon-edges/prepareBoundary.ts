// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (orthogonal projection onto an edge).
import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalPlanarPolygonEdges } from "../../physics/collision/PhysicalPlanarPolygonEdges";
import type { IPlanarBoundaryBest } from "./IPlanarBoundaryBest";
import { prepareNearestOnSegment } from "./prepareNearestOnSegment";

/**
 * Bind a polygon for the nearest boundary point to a point and its distance.
 *
 * A two-vertex polygon is one segment; the first edge wins a tie.
 */
export function prepareBoundary(
  polygon: readonly PhysicalPlanarPolygon.IPoint[],
): (
  point: PhysicalPlanarPolygon.IPoint,
) => PhysicalPlanarPolygonEdges.IBoundaryResult {
  if (polygon.length === 1) {
    const first: PhysicalPlanarPolygon.IPoint = polygon[0]!;
    return (point): PhysicalPlanarPolygonEdges.IBoundaryResult => ({
      nearest: { ...first },
      distance: Math.hypot(point.x - first.x, point.y - first.y),
    });
  }
  const edges: readonly ((
    point: PhysicalPlanarPolygon.IPoint,
  ) => PhysicalPlanarPolygonEdges.INearestOnSegmentResult)[] = (
    polygon.length === 2 ? polygon.slice(0, 1) : polygon
  ).map((a, i) =>
    prepareNearestOnSegment(a, polygon[(i + 1) % polygon.length]!),
  );
  return (point): PhysicalPlanarPolygonEdges.IBoundaryResult => {
    let best: IPlanarBoundaryBest = {
      nearest: { ...point },
      distance: Infinity,
    };
    for (let i: number = 0; i < edges.length; i++) {
      const candidate: PhysicalPlanarPolygonEdges.INearestOnSegmentResult = edges[i]!(
        point,
      );
      if (candidate.distance < best.distance) best = candidate;
    }
    return best;
  };
}
