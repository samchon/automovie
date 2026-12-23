import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSingularDecomposition } from "@automovie/interface";

/**
 * Decompose a matrix as far as binary64 resolves the angles between its
 * columns.
 *
 * The computed inner product of two columns with `m` entries is uncertain by
 * `m eps` times their lengths. A smaller product is no evidence of an angle, so
 * the rotations stop there, for a matrix of any size.
 *
 * @param maxSweeps Passes over all pairs of columns before the solve is
 *   refused.
 * @todo Missing in `@automovie/geometry`: a `decomposeSingularMatrix` that
 *   derives this tolerance and takes no entry limit. It then replaces this
 *   function. Its least admitted tolerance is 64 roundings today.
 */
export function decomposeRecoveryMatrix(
  rows: readonly (readonly number[])[],
  maxSweeps: number,
): IAutoMovieSingularDecomposition {
  const width: number = rows[0]?.length ?? 0;
  return AutoMovieGeometryMath.decomposeSingularMatrix(rows, {
    maxEntries: Math.max(1, width * Math.max(rows.length, width)),
    maxSweeps,
    orthogonalityTolerance: Math.max(64, rows.length) * Number.EPSILON,
  });
}
