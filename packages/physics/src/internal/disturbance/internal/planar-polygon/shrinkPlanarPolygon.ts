// After IHMC Robotics, ConvexPolygonScaler.scaleConvexPolygon l.75-190.
import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import { prepareCross } from "../planar-polygon-edges/prepareCross";
import { clipPlanarPolygon } from "./clipPlanarPolygon";
import { planarPolygonCentroid } from "./planarPolygonCentroid";

/**
 * Shrink a clockwise polygon inward by a distance, metres.
 *
 * Each edge line moves in and clips the polygon; an emptied polygon
 * collapses to its centroid. A segment shortens at each end down to its
 * middle; a point stays. A distance within 1e-10 of zero copies the polygon.
 */
export function shrinkPlanarPolygon(
  polygon: readonly PhysicalPlanarPolygon.IPoint[],
  distance: number,
): PhysicalPlanarPolygon.IPoint[] {
  if (Math.abs(distance) < 1.0e-10 || polygon.length <= 1)
    return polygon.map((
      p: PhysicalPlanarPolygon.IPoint,
    ): PhysicalPlanarPolygon.IPoint => ({ ...p }));
  if (polygon.length === 2) {
    const a: PhysicalPlanarPolygon.IPoint = polygon[0]!;
    const b: PhysicalPlanarPolygon.IPoint = polygon[1]!;
    const length: number = Math.hypot(b.x - a.x, b.y - a.y);
    if (length < 2 * distance)
      return [{ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }];
    const t: number = distance / length;
    return [
      { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t },
      { x: a.x + (b.x - a.x) * (1 - t), y: a.y + (b.y - a.y) * (1 - t) },
    ];
  }
  let out: PhysicalPlanarPolygon.IPoint[] = [...polygon];
  for (let k: number = 0; k < polygon.length && out.length > 0; k++) {
    const a: PhysicalPlanarPolygon.IPoint = polygon[k]!;
    const b: PhysicalPlanarPolygon.IPoint = polygon[(k +
      1) %
      polygon.length]!;
    const length: number = Math.hypot(b.x - a.x, b.y - a.y);

    // Inside a clockwise polygon is right of each edge; the moved line
    // keeps the points at least the distance to the right.
    const cross: (point: PhysicalPlanarPolygon.IPoint) => number =
      prepareCross(a, b);
    function side(p: PhysicalPlanarPolygon.IPoint): number {
      return -cross(p) / length - distance;
    }
    out = clipPlanarPolygon(out, side);
  }
  return out.length > 0 ? out : [planarPolygonCentroid(polygon)];
}
