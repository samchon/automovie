import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieQrDesignReduction,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapDesignFactor,
  IAutoMovieSingularDecomposition,
  IAutoMovieSingularMatrixBudget,
} from "@automovie/interface";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";

/**
 * Measure independent local observability in a rectangular undamped
 * least-squares design.
 */
export function factorRecoveryMapDesign(
  design: readonly (readonly number[])[],
  right: readonly number[],
  minimumRatio: number,
  budget: Pick<IAutoMovieRecoveryCameraMapBudget, "maxSingularSweeps" | "maxLinearEntries">,
): IAutoMovieRecoveryMapDesignFactor {
  const width: number = design[0]?.length ?? 0;
  if (width < 1 || design.length !== right.length)
    throw new Error("camera-map: inadmissible local design dimensions");
  if ((design.length + width) * width > budget.maxLinearEntries)
    throw new RecoverySolverRefusal(
      "exhausted",
      "camera-map: the local design exceeds its linear entries",
    );
  const scales: number[] = new Array<number>(width).fill(0);
  for (const row of design) {
    if (row.length !== width)
      throw new Error("camera-map: rectangular local design required");
    for (let column: number = 0; column < width; column++)
      scales[column] = Math.hypot(scales[column]!, row[column]!);
  }
  for (let column: number = 0; column < width; column++)
    if (scales[column]! <= 0)
      throw new RecoverySolverRefusal("singular", "camera-map: unresolved local direction");
  const rowCount: number = design.length;
  const rows: number[][] = new Array<number[]>(rowCount);
  for (let r: number = 0; r < rowCount; r++) {
    const src: readonly number[] = design[r]!;
    const dst: number[] = new Array<number>(width);
    for (let column: number = 0; column < width; column++)
      dst[column] = src[column]! / scales[column]!;
    rows[r] = dst;
  }
  const options: IAutoMovieSingularMatrixBudget = {
    maxEntries: budget.maxLinearEntries,
    maxSweeps: budget.maxSingularSweeps,
    orthogonalityTolerance: 1e-12,
  };
  const compressed: IAutoMovieQrDesignReduction | null =
    rows.length >= 2 * width
      ? AutoMovieGeometryMath.reduceQrDesign(rows, right, {
          maxEntries: budget.maxLinearEntries,
          maxWork: rows.length * width * (width + 1),
        })
      : null;
  const solveRows: number[][] = compressed?.rows ?? rows;
  const solveRight: readonly number[] = compressed?.right ?? right;
  const rank: IAutoMovieSingularDecomposition =
    AutoMovieGeometryMath.decomposeSingularMatrix(solveRows, options);
  const designRatio: number =
    rank.singularValues[width - 1]! / rank.singularValues[0]!;
  if (designRatio < minimumRatio)
    throw new RecoverySolverRefusal("singular", "camera-map: rank-degenerate local design");
  return { scales, rows, solveRows, solveRight, rank, designRatio };
}
