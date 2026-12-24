import { AutoMovieGeometrySegmentGeometryOperations } from "@automovie/geometry";

import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalPlanarPolygonEdges } from "../../physics/collision/PhysicalPlanarPolygonEdges";
const { segmentShare } = AutoMovieGeometrySegmentGeometryOperations;

/**
 * Bind segment `a b` for the nearest point to a point, clamped to the
 * segment, and its distance; a degenerate segment answers `a`.
 */
export function prepareNearestOnSegment(
  a: PhysicalPlanarPolygon.IPoint,
  b: PhysicalPlanarPolygon.IPoint,
): (
  point: PhysicalPlanarPolygon.IPoint,
) => PhysicalPlanarPolygonEdges.INearestOnSegmentResult {
  const { x, y }: PhysicalPlanarPolygon.IPoint = a;
  const dx: number = b.x - x;
  const dy: number = b.y - y;
  const length2: number = dx * dx + dy * dy;
  return (
    point,
  ): PhysicalPlanarPolygonEdges.INearestOnSegmentResult => {
    const u: number = segmentShare(
      (point.x - x) * dx + (point.y - y) * dy,
      length2,
    );
    const nearest: PhysicalPlanarPolygon.IPoint = {
      x: x + dx * u,
      y: y + dy * u,
    };
    return {
      nearest,
      distance: Math.hypot(point.x - nearest.x, point.y - nearest.y),
    };
  };
}
