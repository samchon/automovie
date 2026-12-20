// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (orthogonalProjection).
import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalPlanarPolygonEdges } from "../../physics/collision/PhysicalPlanarPolygonEdges";
import { prepareBoundary } from "../planar-polygon-edges/prepareBoundary";
import { preparePlanarPolygonInside } from "./preparePlanarPolygonInside";

/**
 * Bind a clockwise, non-empty polygon for a point's orthogonal projection.
 *
 * A copy of the point inside, else the nearest boundary point; one or two
 * vertices always answer the boundary.
 */
export function preparePlanarPolygonProject(
  polygon: readonly PhysicalPlanarPolygon.IPoint[],
  inside: (point: PhysicalPlanarPolygon.IPoint) => boolean = preparePlanarPolygonInside(
    polygon,
  ),
): (
  point: PhysicalPlanarPolygon.IPoint,
) => PhysicalPlanarPolygon.IPoint {
  const boundary: (
    point: PhysicalPlanarPolygon.IPoint,
  ) => PhysicalPlanarPolygonEdges.IBoundaryResult =
    prepareBoundary(polygon);
  if (polygon.length < 3)
    return (
      point: PhysicalPlanarPolygon.IPoint,
    ): PhysicalPlanarPolygon.IPoint => boundary(point).nearest;
  return (
    point: PhysicalPlanarPolygon.IPoint,
  ): PhysicalPlanarPolygon.IPoint =>
    inside(point) ? { ...point } : boundary(point).nearest;
}
