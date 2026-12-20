// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (canObserverSeeEdge).
import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import { prepareCross } from "./prepareCross";

/** Bind a clockwise edge `a → b` to test points strictly on its left. */
export function prepareOuter(
  a: PhysicalPlanarPolygon.IPoint,
  b: PhysicalPlanarPolygon.IPoint,
): (point: PhysicalPlanarPolygon.IPoint) => boolean {
  const cross: (
    point: PhysicalPlanarPolygon.IPoint,
  ) => number = prepareCross(a, b);
  return (point: PhysicalPlanarPolygon.IPoint): boolean =>
    cross(point) > 0;
}
