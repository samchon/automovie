import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPhotoPart } from "../../photo/IPhotoPart";
import type { IPhotoFacePoint } from "../../photo/runtime/structures/IPhotoFacePoint";

/**
 * Measure the widest gap of a condition in its unit.
 *
 * @returns Null when a point is missing or the unit has no length.
 */
export function measurePhotoCondition(
  condition: IPhotoPart.ICondition,
  places: ReadonlyMap<string, IPhotoFacePoint>,
): number | null {
  function distance([from, to]: readonly [string, string]): number | null {
    const a: IPhotoFacePoint | undefined = places.get(from);
    const b: IPhotoFacePoint | undefined = places.get(to);
    return a && b ? AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y) : null;
  }
  const unit = distance(condition.unit);
  if (unit === null || unit <= 0) return null;
  let widest = 0;
  for (const pair of condition.pairs) {
    const width = distance(pair);
    if (width === null) return null;
    widest = Math.max(widest, width);
  }
  const ratio = widest / unit;
  // Plain acceptance rejects a missing point, coincident unit points and overflow.
  return ratio >= 0 && ratio < Infinity ? ratio : null;
}
