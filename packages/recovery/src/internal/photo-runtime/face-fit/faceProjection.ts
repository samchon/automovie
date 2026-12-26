import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IFaceSpanTable } from "./IFaceSpanTable";
import type { IPoint } from "./IPoint";
import type { IProjection } from "./IProjection";

/**
 * Measure every chord of a table between placed sites.
 *
 * @param spatial Include the depth of the sites, which only a mesh knows.
 * @returns `null` when a site is missing or a chord has no usable length.
 */
export function faceProjection(
  table: IFaceSpanTable,
  sites: Readonly<Record<string, IPoint>>,
  spatial: boolean = false,
): IProjection | null {
  function distance([from, to]: readonly [string, string]): number {
    const a: IPoint | undefined = sites[from];
    const b: IPoint | undefined = sites[to];
    if (!a || !b) return NaN;
    return AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y, spatial ? a.depth - b.depth : 0);
  }
  const unit: number = distance(table.unit);
  const spans: Record<string, number> = {};
  for (const [name, ends] of Object.entries(table.spans)) {
    const span: number = distance(ends);
    // Plain positive acceptance rejects a missing site and an overflowed ratio.
    if (!(span > 0 && span / unit < Infinity)) return null;
    spans[name] = span;
  }
  return unit > 0 ? { unit, spans } : null;
}
