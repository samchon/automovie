import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryPhotoBoardFit } from "./IRecoveryPhotoBoardFit";
import type { IRecoveryPhotoCalibrationPolicy } from "./IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { resolveRecoveryPhotoLensModel } from "./resolveRecoveryPhotoLensModel";

/**
 * Recover the pinhole chart from independently oriented planar views.
 *
 * In one common image similarity solve hᵀBk = 0 and hᵀBh = kᵀBk for
 * B = K⁻ᵀ K⁻¹. Extract K from the upper Cholesky factor. See Zhang,
 * A Flexible New Technique for Camera Calibration, §§2–3 and Appendix B.
 * A held skew or principal point and a shared focal length are further linear
 * equations of B, so that fewer views suffice.
 * https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/tr98-71.pdf
 */
export function seedRecoveryPhotoLens(
  views: readonly IRecoveryPhotoBoardFit[],
  width: number,
  height: number,
  policy: IRecoveryPhotoCalibrationPolicy,
  maxSweeps: number,
): IRecoveryPhotoLens {
  const cx: number = (width - 1) / 2;
  const cy: number = (height - 1) / 2;
  const scale: number = Math.max(width, height);
  const rows: number[][] = [];
  function form(
    [x, y, z]: AutoMovieVector3Tuple,
    [u, v, w]: AutoMovieVector3Tuple,
  ): number[] {
    return [x * u, x * v + y * u, y * v, x * w + z * u, y * w + z * v, z * w];
  }
  for (const { homography: h } of views) {
    const first: AutoMovieVector3Tuple = [
      (h[0]! - cx * h[6]!) / scale,
      (h[3]! - cy * h[6]!) / scale,
      h[6]!,
    ];
    const second: AutoMovieVector3Tuple = [
      (h[1]! - cx * h[7]!) / scale,
      (h[4]! - cy * h[7]!) / scale,
      h[7]!,
    ];
    const norm: number = Math.hypot(...first, ...second);
    // Detects arithmetic overflow in the normalized homography column norm.
    if (norm <= 0 || norm === Infinity)
      throw new RecoverySolverRefusal("singular", "photo-board: unresolved plane columns");
    for (let i: number = 0; i < 3; i++) {
      first[i] = first[i]! / norm;
      second[i] = second[i]! / norm;
    }
    const other: number[] = form(second, second);
    rows.push(
      form(first, second),
      form(first, first).map(
        (value: number, i: number): number => value - other[i]!,
      ),
    );
  }
  const held: readonly string[] = policy.held ?? [];
  if (held.includes("skew")) rows.push([0, 1, 0, 0, 0, 0]);
  if (held.includes("cx")) rows.push([0, 0, 0, 1, 0, 0]);
  if (held.includes("cy")) rows.push([0, 0, 0, 0, 1, 0]);
  if (policy.focal === "shared") rows.push([Math.SQRT1_2, 0, -Math.SQRT1_2, 0, 0, 0]);
  while (rows.length < 6) rows.push([0, 0, 0, 0, 0, 0]);
  const factors: IAutoMovieSingularDecomposition = AutoMovieGeometryMath.decomposeSingularMatrix(
    rows,
    {
      maxEntries: Math.max(36, rows.length * 6),
      maxSweeps,
      orthogonalityTolerance: 64 * Number.EPSILON,
    },
  );
  const spectrum: number[] = factors.singularValues;
  if (
    factors.numericalRank < 5 ||
    spectrum[4]! / spectrum[0]! < policy.minimumRatio ||
    spectrum[5]! / spectrum[4]! > policy.maximumNullRatio
  )
    throw new RecoverySolverRefusal("singular", "photo-board: insufficient independent plane orientations");
  const formVector: number[] = factors.rightColumns[5]!;
  const sign: number = Math.sign(formVector[0]!);
  const a: number = Math.sqrt(sign * formVector[0]!);
  const b: number = sign * formVector[1]! / a;
  const c: number = sign * formVector[3]! / a;
  const d: number = Math.sqrt(sign * formVector[2]! - b * b);
  const e: number = (sign * formVector[4]! - b * c) / d;
  const f: number = Math.sqrt(sign * formVector[5]! - c * c - e * e);
  const matrix: number[] = [
    scale * f / a,
    -scale * b * f / (a * d),
    cx + scale * (b * e - c * d) / (a * d),
    0,
    scale * f / d,
    cy - scale * e / d,
    0,
    0,
    1,
  ];
  // Detects arithmetic overflow or nonpositive focal lengths from Cholesky extraction.
  if (
    matrix.some((value: number): boolean => Math.abs(value) === Infinity) ||
    matrix[0]! <= 0 ||
    matrix[4]! <= 0
  )
    throw new RecoverySolverRefusal("singular", "photo-board: no positive definite camera metric");
  if (held.includes("skew")) matrix[1] = 0;
  if (held.includes("cx")) matrix[2] = cx;
  if (held.includes("cy")) matrix[5] = cy;
  if (policy.focal === "shared") {
    matrix[0] = Math.sqrt(matrix[0]! * matrix[4]!);
    matrix[4] = matrix[0];
  }
  const count: number = resolveRecoveryPhotoLensModel(policy.model).coefficients.length;
  return { matrix, model: policy.model, distortion: count === 0 ? null : new Array<number>(count).fill(0) };
}
