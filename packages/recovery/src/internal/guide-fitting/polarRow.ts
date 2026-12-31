import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieRecoveryGuideFitting } from "../../guides";
import type { IGuideRow } from "./IGuideRow";
import type { IRadialPoint } from "./IRadialPoint";
import { angleSpan } from "./angleSpan";

/**
 * Require one strict revolution about the origin.
 *
 * Each edge must face the origin on the same side. Counting seam crossings
 * additionally excludes loops that go around the origin more than once.
 */
export function polarRow(row: AutoMovieRecoveryGuideFitting.ISection): IGuideRow | null {
  if (!row.closed || row.pointsMm.length < 3) return null;
  const points: IRadialPoint[] = [];
  for (const [u, v] of row.pointsMm) {
    const radiusMm: number = AutoMovieGeometryMath.hypot(u, v);
    // A diagonal can exceed the range of its individual coordinates.
    if (radiusMm === 0 || radiusMm === Infinity) return null;
    const direction: number = AutoMovieGeometryMath.atan2(v, u);
    const angle: number = direction === -Math.PI ? Math.PI : direction;
    points.push({ angle, x: AutoMovieGeometryMath.cos(angle), y: AutoMovieGeometryMath.sin(angle), radiusMm });
  }
  let turns: number = 0;
  let clockwise: boolean = false;
  let first: number = 0;
  for (let i: number = 0; i < points.length; ++i) {
    const a: IRadialPoint = points[i]!;
    const b: IRadialPoint = points[(i + 1) % points.length]!;
    const cross: number = a.x * b.y - a.y * b.x;
    if (cross === 0 || a.angle === b.angle) return null;
    if (i === 0) clockwise = cross < 0;
    if (clockwise !== (cross < 0)) return null;
    if ((clockwise ? angleSpan(b.angle, a.angle) : angleSpan(a.angle, b.angle)) >= Math.PI) return null;
    if (clockwise === (a.angle < b.angle)) ++turns;
    if (a.angle < points[first]!.angle) first = i;
  }
  if (turns !== 1) return null;
  if (clockwise) {
    points.reverse();
    first = points.length - 1 - first;
  }
  return { stationMm: row.stationMm, points: points.slice(first).concat(points.slice(0, first)), clockwise };
}
