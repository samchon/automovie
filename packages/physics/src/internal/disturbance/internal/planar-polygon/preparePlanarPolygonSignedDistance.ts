// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (signedDistance).
import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalPlanarPolygonEdges } from "../../physics/collision/PhysicalPlanarPolygonEdges";
import { prepareBoundary } from "../planar-polygon-edges/prepareBoundary";
import { prepareSegmentDistance } from "../planar-polygon-edges/prepareSegmentDistance";
import { preparePlanarPolygonInside } from "./preparePlanarPolygonInside";

/**
 * Bind a clockwise polygon for a point's signed distance to it, metres.
 *
 * Negative inside; unsigned for one or two vertices; NaN for no vertex.
 */
export function preparePlanarPolygonSignedDistance(
  polygon: readonly PhysicalPlanarPolygon.IPoint[],
): (point: PhysicalPlanarPolygon.IPoint) => number {
  if (polygon.length === 0) return (): number => Number.NaN;
  if (polygon.length < 3)
    return prepareSegmentDistance(
      polygon,
    );
  const boundary: (
    point: PhysicalPlanarPolygon.IPoint,
  ) => PhysicalPlanarPolygonEdges.IBoundaryResult =
    prepareBoundary(polygon);
  const inside: (point: PhysicalPlanarPolygon.IPoint) => boolean = preparePlanarPolygonInside(
    polygon,
  );
  return (point: PhysicalPlanarPolygon.IPoint): number => {
    const distance: number = boundary(point).distance;
    return inside(point) ? -distance : distance;
  };
}
