import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type { IAutoMovieSingularDecomposition } from "@automovie/interface";

import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";

/** The rotation nearest to nine row-major entries, or null for a rank of one. */
export function turnRecoveryMatrix(
  entries: readonly number[],
  maxSweeps: number,
): number[] | null {
  const { leftColumns, rightColumns, numericalRank }: IAutoMovieSingularDecomposition =
    decomposeRecoveryMatrix(
      [entries.slice(0, 3), entries.slice(3, 6), entries.slice(6, 9)],
      maxSweeps,
    );
  if (numericalRank < 2) return null;
  // Two pairs of directions fix the rotation. The third follows with the hand
  // of a rotation, whatever the sign or size of its singular value.
  const [u0, u1]: readonly (readonly number[])[] = leftColumns,
    [v0, v1]: readonly (readonly number[])[] = rightColumns;
  const u2: number[] = AutoMovieGeometryMatrix3.apply(
    AutoMovieGeometryMatrix3.skew(u0!),
    u1!,
  ),
    v2: number[] = AutoMovieGeometryMatrix3.apply(
      AutoMovieGeometryMatrix3.skew(v0!),
      v1!,
    );
  return Array.from({ length: 9 }, (_: unknown, at: number): number => {
    const row: number = Math.floor(at / 3),
      column: number = at % 3;
    return u0![row]! * v0![column]! + u1![row]! * v1![column]! + u2[row]! * v2[column]!;
  });
}
