import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import { prepareCross } from "../planar-polygon-edges/prepareCross";
import { clipPlanarPolygon } from "./clipPlanarPolygon";
import { planarPolygonHull } from "./planarPolygonHull";
import { preparePlanarPolygonInside } from "./preparePlanarPolygonInside";

/**
 * Bind a clockwise clipping polygon for its intersection with subjects.
 *
 * An empty clipper keeps nothing; one or two clipper vertices keep those
 * inside the subject; a point or segment subject keeps its vertices on no
 * edge's outer side; otherwise each clipper edge clips the subject.
 */
export function preparePlanarPolygonIntersect(
  second: readonly PhysicalPlanarPolygon.IPoint[],
): (
  first: readonly PhysicalPlanarPolygon.IPoint[],
) => PhysicalPlanarPolygon.IPoint[] {
  if (second.length === 0)
    return (): PhysicalPlanarPolygon.IPoint[] => [];
  if (second.length < 3)
    return (first): PhysicalPlanarPolygon.IPoint[] => {
    if (first.length === 0) return [];
    const inside: (point: PhysicalPlanarPolygon.IPoint) => boolean = preparePlanarPolygonInside(
      first,
    );
    return planarPolygonHull(second.filter(inside));
  };
  const sides: ((point: PhysicalPlanarPolygon.IPoint) => number)[] = second.map(
    (
      a: PhysicalPlanarPolygon.IPoint,
      i: number,
    ): ((
      point: PhysicalPlanarPolygon.IPoint,
    ) => number) => {
      const cross: (b: PhysicalPlanarPolygon.IPoint) => number = prepareCross(
        a,
        second[(i + 1) % second.length]!,
      );
      return (point: PhysicalPlanarPolygon.IPoint): number => -cross(point);
    },
  );
  return (first): PhysicalPlanarPolygon.IPoint[] => {
    if (first.length < 3)
      return planarPolygonHull(first.filter((point) => sides.every((side) => !(side(point) < 0))));
    let out: PhysicalPlanarPolygon.IPoint[] = [...first];
    for (const side of sides) {
      if (out.length === 0) break;
      out = clipPlanarPolygon(out, side);
    }
    return out;
  };
}
