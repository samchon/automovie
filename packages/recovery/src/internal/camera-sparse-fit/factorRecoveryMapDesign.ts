import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieQrDesignReduction,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapDesignFactor,
} from "../contracts";

import type { IRecoveryDesignBlocks } from "../least-squares/IRecoveryDesignBlocks";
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
  blocks?: IRecoveryDesignBlocks,
): IAutoMovieRecoveryMapDesignFactor {
  const stored: number = design[0]?.length ?? 0;
  const width: number = blocks?.width ?? stored;
  const shared: number = blocks?.shared ?? stored;
  if (width < 1 || design.length !== right.length)
    throw new Error("camera-map: inadmissible local design dimensions");
  const scales: number[] = new Array<number>(width).fill(0);
  for (let r = 0; r < design.length; r++) {
    const row = design[r]!;
    if (row.length !== stored)
      throw new Error("camera-map: rectangular local design required");
    const shift = blocks ? blocks.offsets[r]! - shared : 0;
    for (let k = 0; k < stored; k++) {
      const column = k < shared ? k : k + shift;
      scales[column] = AutoMovieGeometryMath.hypot(scales[column]!, row[k]!);
    }
  }
  for (let column: number = 0; column < width; column++)
    if (scales[column]! <= 0)
      throw new RecoverySolverRefusal("singular", "camera-map: unresolved local direction");
  const rowCount: number = design.length;
  const rows: number[][] = new Array<number[]>(rowCount);
  for (let r: number = 0; r < rowCount; r++) {
    const src: readonly number[] = design[r]!;
    // Expand once for full rank qualification, in the original column order.
    const dst: number[] = new Array<number>(width);
    if (blocks) dst.fill(0);
    const shift = blocks ? blocks.offsets[r]! - shared : 0;
    for (let k = 0; k < stored; k++) {
      const column = k < shared ? k : k + shift;
      dst[column] = src[k]! / scales[column]!;
    }
    rows[r] = dst;
  }
  const compressed: IAutoMovieQrDesignReduction | null =
    rows.length >= 2 * width ? reduceRecoveryDesign(rows, right) : null;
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
