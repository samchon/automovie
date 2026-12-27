import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";

/**
 * Longest way a point went between two pictures, as a part of the picture's
 * height. An object that appears, disappears or changes its number of points
 * counts as a full picture, because no way of it is known.
 */
export function measurePictureStep(
  from: AutoMovieRenderCapture.IPicturePoints,
  to: AutoMovieRenderCapture.IPicturePoints,
): number {
  let longest: number = 0;
  for (const [id, points] of to) {
    const before: readonly (readonly [number, number])[] | undefined =
      from.get(id);
    if (before === undefined || before.length !== points.length) return 1;
    for (const [index, [x, y]] of points.entries())
      longest = Math.max(
        longest,
        AutoMovieGeometryMath.hypot(x - before[index]![0], y - before[index]![1]),
      );
  }
  for (const id of from.keys()) if (!to.has(id)) return 1;
  return longest;
}
