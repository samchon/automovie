// Ported from IHMC Robotics, Euclid (Apache-2.0): ConvexPolygon2D.scale.
import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";

/** Move each vertex to `about + factor (vertex - about)`, keeping the order. */
export function scalePlanarPolygon(
  polygon: readonly PhysicalPlanarPolygon.IPoint[],
  about: PhysicalPlanarPolygon.IPoint,
  factor: number,
): PhysicalPlanarPolygon.IPoint[] {
  return polygon.map(
    (
      p: PhysicalPlanarPolygon.IPoint,
    ): PhysicalPlanarPolygon.IPoint => ({
      x: about.x + factor * (p.x - about.x),
      y: about.y + factor * (p.y - about.y),
    }),
  );
}
