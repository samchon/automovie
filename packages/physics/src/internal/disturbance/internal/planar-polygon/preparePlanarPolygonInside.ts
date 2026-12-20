// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (isPoint2DInsideConvexPolygon2D, no epsilon).
import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import { prepareOuter } from "../planar-polygon-edges/prepareOuter";
import { prepareSegmentDistance } from "../planar-polygon-edges/prepareSegmentDistance";

/**
 * Bind a clockwise polygon to test a point inside it or on its boundary.
 *
 * On the vertex for one vertex, on the segment for two, else on no edge's
 * outer side; never for an empty polygon.
 */
export function preparePlanarPolygonInside(
  polygon: readonly PhysicalPlanarPolygon.IPoint[],
): (point: PhysicalPlanarPolygon.IPoint) => boolean {
  if (polygon.length === 0) return (): boolean => false;
  if (polygon.length < 3) {
    const distance: (point: PhysicalPlanarPolygon.IPoint) => number =
      prepareSegmentDistance(polygon);
    return (point: PhysicalPlanarPolygon.IPoint): boolean => distance(point) <=
      0;
  }
  const outer: readonly ((
    point: PhysicalPlanarPolygon.IPoint,
  ) => boolean)[] = polygon.map(
    (
      a: PhysicalPlanarPolygon.IPoint,
      i: number,
    ): ((
      point: PhysicalPlanarPolygon.IPoint,
    ) => boolean) =>
      prepareOuter(a, polygon[(i + 1) % polygon.length]!),
  );
  return (point: PhysicalPlanarPolygon.IPoint): boolean => {
    for (let i: number = 0; i < outer.length; i++)
      if (outer[i]!(point)) return false;
    return true;
  };
}
