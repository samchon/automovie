// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (orthogonal projection onto an edge).
import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalPlanarPolygonEdges } from "../../physics/collision/PhysicalPlanarPolygonEdges";
import { prepareNearestOnSegment } from "./prepareNearestOnSegment";

/** Bind a polygon of one or two vertices for a point's distance to it, metres. */
export function prepareSegmentDistance(
  polygon: readonly PhysicalPlanarPolygon.IPoint[],
): (point: PhysicalPlanarPolygon.IPoint) => number {
  const first: PhysicalPlanarPolygon.IPoint = polygon[0]!;
  if (polygon.length === 1)
    return (point): number =>
      Math.hypot(point.x - first.x, point.y - first.y);
  const nearest: (
    point: PhysicalPlanarPolygon.IPoint,
  ) => PhysicalPlanarPolygonEdges.INearestOnSegmentResult = prepareNearestOnSegment(
    first,
    polygon[1]!,
  );
  return (point): number => nearest(point).distance;
}
