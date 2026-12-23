import type {
  IAutoMovieQrDesignReduction,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapDesignFactor,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";

import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
import { reduceRecoveryDesign } from "../least-squares/reduceRecoveryDesign";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";

/**
 * Measure independent local observability in a rectangular undamped
 * least-squares design.
 */
export function factorRecoveryMapDesign(
  design: readonly (readonly number[])[],
  right: readonly number[],
  minimumRatio: number,
  budget: Pick<IAutoMovieRecoveryCameraMapBudget, "maxSingularSweeps">,
): IAutoMovieRecoveryMapDesignFactor {
  const width: number = design[0]?.length ?? 0;
  if (width < 1 || design.length !== right.length)
    throw new Error("camera-map: inadmissible local design dimensions");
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
  const compressed: IAutoMovieQrDesignReduction | null =
    rows.length >= 2 * width
      ? reduceRecoveryDesign(rows, right)
      : null;
  const solveRows: number[][] = compressed?.rows ?? rows;
  const solveRight: readonly number[] = compressed?.right ?? right;
  const rank: IAutoMovieSingularDecomposition =
    decomposeRecoveryMatrix(solveRows, budget.maxSingularSweeps);
  const designRatio: number =
    rank.singularValues[width - 1]! / rank.singularValues[0]!;
  if (designRatio < minimumRatio)
    throw new RecoverySolverRefusal("singular", "camera-map: rank-degenerate local design");
  return { scales, rows, solveRows, solveRight, rank, designRatio };
}
