import { AutoMovieGeometryPlanarAreaOperations } from "@automovie/geometry";

import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
const { clipPlanarPolygonEdge } = AutoMovieGeometryPlanarAreaOperations;
import { planarPolygonHull } from "./planarPolygonHull";

/**
 * Clip a polygon to the side where `side` is not negative, then rebuild its
 * clockwise hull.
 */
export function clipPlanarPolygon(
  polygon: readonly PhysicalPlanarPolygon.IPoint[],
  side: (point: PhysicalPlanarPolygon.IPoint) => number,
): PhysicalPlanarPolygon.IPoint[] {
  return planarPolygonHull(
    clipPlanarPolygonEdge(
      polygon,
      side,
      0,
      (
        p: PhysicalPlanarPolygon.IPoint,
        q: PhysicalPlanarPolygon.IPoint,
        sp: number,
        sq: number,
      ): PhysicalPlanarPolygon.IPoint => {
        const t: number = sp / (sp - sq);
        return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
      },
    ),
  );
}
