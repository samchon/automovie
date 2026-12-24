import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieQrDesignReduction } from "@automovie/interface";

/**
 * Compress a least-squares design of any size to a triangle with the same
 * minimizer.
 *
 * The kernel asks for limits of entries and work. The exact needs of this
 * design are given, so no size is refused.
 */
export function reduceRecoveryDesign(
  rows: readonly (readonly number[])[],
  right: readonly number[],
): IAutoMovieQrDesignReduction {
  const width: number = rows[0]?.length ?? 0;
  return AutoMovieGeometryMath.reduceQrDesign(rows, right, {
    maxEntries: width * Math.max(rows.length, width + 1),
    maxWork: rows.length * width * (width + 1),
  });
}
