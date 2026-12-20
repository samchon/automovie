// Ported from IHMC Robotics, Euclid (Apache-2.0):
// src/geometry/java/us/ihmc/euclid/geometry/tools/EuclidGeometryPolygonTools.java
// (lineOfSightStartIndex, lineOfSightEndIndex, canObserverSeeEdge).
import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalPlanarPolygonEdges } from "../../physics/collision/PhysicalPlanarPolygonEdges";
import { prepareOuter } from "./prepareOuter";
import { prepareSegmentDistance } from "./prepareSegmentDistance";

/**
 * Bind a clockwise polygon for an observer's line-of-sight vertex indices.
 *
 * The start begins the first visible edge after an invisible one, the end
 * the first invisible edge after a visible one; undefined when no edge is
 * visible or the observer lies on a degenerate polygon.
 */
export function prepareLineOfSight(
  polygon: readonly PhysicalPlanarPolygon.IPoint[],
): (
  observer: PhysicalPlanarPolygon.IPoint,
) => PhysicalPlanarPolygonEdges.ILineOfSightResult | undefined {
  const n: number = polygon.length;
  if (n === 0) return (): undefined => undefined;
  if (n === 1) {
    const { x, y }: PhysicalPlanarPolygon.IPoint = polygon[0]!;
    return (
      observer,
    ): PhysicalPlanarPolygonEdges.ILineOfSightResult | undefined =>
      x === observer.x && y === observer.y ? undefined : { start: 0, end: 0 };
  }
  if (n === 2) {
    const distance: (
      point: PhysicalPlanarPolygon.IPoint,
    ) => number = prepareSegmentDistance(polygon);
    const outer: (
      point: PhysicalPlanarPolygon.IPoint,
    ) => boolean = prepareOuter(polygon[0]!, polygon[1]!);
    return (
      observer,
    ): PhysicalPlanarPolygonEdges.ILineOfSightResult | undefined => {
      if (distance(observer) <= 0) return undefined;
      const onSide: boolean = outer(observer);
      return onSide ? { start: 0, end: 1 } : { start: 1, end: 0 };
    };
  }
  const sees: readonly ((
    point: PhysicalPlanarPolygon.IPoint,
  ) => boolean)[] = polygon.map((a, i) =>
    prepareOuter(a, polygon[(i + 1) % n]!),
  );
  return (
    observer,
  ): PhysicalPlanarPolygonEdges.ILineOfSightResult | undefined => {
    let start: number = -1;
    let end: number = -1;
    let previous: boolean = sees[n - 1]!(observer);
    for (let edge: number = 0; edge < n; edge++) {
      const now: boolean = sees[edge]!(observer);
      if (!previous && now && start < 0) start = edge;
      if (previous && !now && end < 0) end = edge;
      previous = now;
    }
    return start >= 0 && end >= 0 ? { start, end } : undefined;
  };
}
