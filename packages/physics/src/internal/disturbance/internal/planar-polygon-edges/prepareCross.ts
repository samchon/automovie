// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (canObserverSeeEdge's cross product).
import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";

/** Bind `o` and `a` for the z-component of (a - o) x (b - o) at b. */
export function prepareCross(
  o: PhysicalPlanarPolygon.IPoint,
  a: PhysicalPlanarPolygon.IPoint,
): (b: PhysicalPlanarPolygon.IPoint) => number {
  const { x, y }: PhysicalPlanarPolygon.IPoint = o;
  const dx: number = a.x - x;
  const dy: number = a.y - y;
  return (b: PhysicalPlanarPolygon.IPoint): number =>
    dx * (b.y - y) - dy * (b.x - x);
}
