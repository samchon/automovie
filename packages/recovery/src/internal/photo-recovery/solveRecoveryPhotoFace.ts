import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSingularDecomposition } from "@automovie/interface";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryPhotoBudget } from "./IRecoveryPhotoBudget";
import type { IRecoveryPhotoFace } from "./IRecoveryPhotoFace";
import type { IRecoveryPhotoRow } from "./IRecoveryPhotoRow";

/**
 * Solve the free nuisance coordinates after subtracting fixed contributions.
 *
 * Apply the truncated singular expansion of LAPACK DGELSS to normalized
 * columns. Keep original units on return. Zero columns remain inactive.
 * https://netlib.org/lapack/double/dgelss.f
 *
 * @reference [LAPACK](https://github.com/Reference-LAPACK/lapack): the least squares by
 * singular values
 */
export function solveRecoveryPhotoFace(
  rows: readonly IRecoveryPhotoRow[],
  current: readonly number[],
  active: readonly boolean[],
  budget: IRecoveryPhotoBudget,
): IRecoveryPhotoFace {
  const free: number[] = [];
  const fixed: number[] = [];
  for (const [k, constrained] of active.entries())
    (constrained ? fixed : free).push(k);
  const candidate: number[] = [...current];
  const residual: number[] = rows.map((row: IRecoveryPhotoRow): number => {
    let value: number = row.target;
    for (const k of fixed) {
      value += row.nuisance[k]! * current[k]!;
      if (AutoMovieGeometryMath.overflowsBinary64(value))
        throw new RecoverySolverRefusal("nonfinite", "photo-face: target overflow");
    }
    return value;
  });
  if (rows.length === 0 || free.length === 0)
    return { candidate, residual, omitted: [], rank: 0, singularValues: [], relativeCutoff: 0, reconstructionError: 0 };
  const normalized: number[][] = rows.map((row: IRecoveryPhotoRow): number[] =>
    free.map((k: number): number => row.nuisance[k]!),
  );
  const scales: number[] = [];
  let nonzero: number = 0;
  for (const [index, k] of free.entries()) {
    let scale: number = 0;
    for (const row of normalized) scale = Math.hypot(scale, row[index]!);
    if (AutoMovieGeometryMath.overflowsBinary64(scale))
      throw new RecoverySolverRefusal("nonfinite", "photo-face: column norm overflow");
    candidate[k] = 0;
    scales.push(scale);
    if (scale === 0) continue;
    nonzero++;
    for (const row of normalized) row[index] = row[index]! / scale;
  }
  const factors: IAutoMovieSingularDecomposition = AutoMovieGeometryMath.decomposeSingularMatrix(
    normalized,
    budget,
  );
  const leading: number = factors.singularValues[0]!;
  // The normalized matrix has Frobenius norm sqrt(nonzero) in real arithmetic.
  const relativeCutoff: number = Math.max(
    factors.relativeNullCutoff,
    leading === 0
      ? 0
      : factors.relativeReconstructionResidual * Math.sqrt(nonzero) / leading,
  );
  let targetScale: number = 0;
  for (const value of residual)
    targetScale =
    Math.max(targetScale, Math.abs(value));
  if (targetScale > 0)
    for (let i: number = 0; i < rows.length; i++)
      residual[i] = residual[i]! / targetScale;
  let rank: number = 0;
  while (
    rank < factors.numericalRank &&
    factors.singularValues[rank]! > relativeCutoff * leading
  ) {
    const left: number[] = factors.leftColumns[rank]!;
    const right: number[] = factors.rightColumns[rank]!;
    let projection: number = 0;
    for (let i: number = 0; i < rows.length; i++)
      projection += left[i]! * residual[i]!;
    for (let i: number = 0; i < rows.length; i++)
      residual[i] = residual[i]! - projection * left[i]!;
    const coefficient: number = projection / factors.singularValues[rank]!;
    for (const [index, k] of free.entries())
      candidate[k] =
      candidate[k]! - coefficient * right[index]!;
    rank++;
  }
  const omitted: number[][] = [];
  for (let at: number = rank; at < factors.rightColumns.length; at++) {
    const direction: number[] = new Array<number>(current.length).fill(0);
    let largest: number = 0;
    for (const [index, k] of free.entries()) {
      if (scales[index] === 0) continue;
      direction[k] = factors.rightColumns[at]![index]! / scales[index]!;
      largest = Math.max(largest, Math.abs(direction[k]!));
    }
    // Detects arithmetic overflow when unscaling the nullspace direction.
    if (largest === 0 || largest === Infinity) continue;
    for (const k of free) direction[k] = direction[k]! / largest;
    omitted.push(direction);
  }
  for (const [index, k] of free.entries()) {
    if (scales[index] === 0 || candidate[k] === 0) continue;
    candidate[k] = candidate[k]! * targetScale / scales[index]!;
    // Preserve a representable trial even if the ideal unconstrained
    // change is outside binary64. Only the original rows can certify it.
    if (AutoMovieGeometryMath.overflowsBinary64(candidate[k]!))
      candidate[k] = Math.sign(candidate[k]!) * Number.MAX_VALUE;
  }
  for (let i: number = 0; i < rows.length; i++) {
    residual[i] = residual[i]! * targetScale;
    if (AutoMovieGeometryMath.overflowsBinary64(residual[i]!))
      throw new RecoverySolverRefusal("nonfinite", "photo-face: residual overflow");
  }
  return {
    candidate,
    residual,
    omitted,
    rank,
    relativeCutoff,
    singularValues: factors.singularValues,
    reconstructionError: factors.relativeReconstructionResidual,
  };
}
