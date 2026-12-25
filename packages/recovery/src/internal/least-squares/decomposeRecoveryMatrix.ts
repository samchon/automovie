import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSingularDecomposition } from "@automovie/interface";

/**
 * Decompose a matrix of any size.
 *
 * The kernel asks for a limit of entries. The exact need of this matrix is
 * given, so no size is refused.
 *
 * @param maxSweeps Passes over all pairs of columns before the solve is
 *   refused.
 */
export function decomposeRecoveryMatrix(
  rows: readonly (readonly number[])[],
  maxSweeps: number,
): IAutoMovieSingularDecomposition {
  const width: number = rows[0]?.length ?? 0;
  return AutoMovieGeometryMath.decomposeSingularMatrix(rows, {
    maxEntries: Math.max(1, width * Math.max(rows.length, width)),
    maxSweeps,
  });
}
