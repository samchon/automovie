import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import { PLANAR_POLYGON_EPSILON } from "./PLANAR_POLYGON_EPSILON";
import { walkFloorHull } from "./walkFloorHull";

/**
 * Compute the clockwise convex hull of floor points.
 *
 * Points within the polygon tolerance of an earlier one in x-then-y order
 * are dropped; a collinear set keeps its first two unique points.
 */
export function planarPolygonHull(
  points: readonly PhysicalPlanarPolygon.IPoint[],
): PhysicalPlanarPolygon.IPoint[] {
  const sorted: PhysicalPlanarPolygon.IPoint[] = [...points].sort(
    (
      a: PhysicalPlanarPolygon.IPoint,
      b: PhysicalPlanarPolygon.IPoint,
    ): number => a.x - b.x || a.y - b.y,
  );
  const unique: PhysicalPlanarPolygon.IPoint[] = [];
  for (const p of sorted)
    if (
      !unique.some(
        (q: PhysicalPlanarPolygon.IPoint): boolean =>
          Math.abs(q.x - p.x) <= PLANAR_POLYGON_EPSILON && Math.abs(q.y - p.y) <= PLANAR_POLYGON_EPSILON,
      )
    )
      unique.push({ x: p.x, y: p.y });
  if (unique.length <= 2) return unique;

  // The monotone chain runs counter-clockwise; Euclid's polygons run
  // clockwise.
  const ccw: PhysicalPlanarPolygon.IPoint[] = walkFloorHull(
    unique,
  );
  return ccw.length >= 3 ? ccw.reverse() : unique.slice(0, 2);
}
