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
  // Each private block is eliminated within its own rows first. The work on its
  // rows then grows with its own width and not with that of all blocks.
  let stacked: number[][] = rows;
  let stackedRight: readonly number[] = right;
  if (blocks) {
    const members: Map<number, number[]> = new Map();
    for (let r: number = 0; r < rowCount; r++) {
      const offset: number = blocks.offsets[r]!;
      let own: number[] | undefined = members.get(offset);
      if (!own) members.set(offset, own = []);
      own.push(r);
    }
    stacked = [];
    const targets: number[] = [];
    for (const [offset, own] of members) {
      /** The column of the full design under one column of this block's rows. */
      function placed(k: number): number {
        return k < shared ? k : k + offset - shared;
      }
      const local: number[][] = own.map((r: number): number[] =>
        Array.from({ length: stored }, (_, k: number): number => rows[r]![placed(k)]!));
      const reduced: IAutoMovieQrDesignReduction | null = own.length >= 2 * stored
        ? reduceRecoveryDesign(local, own.map((r: number): number => right[r]!))
        : null;
      if (!reduced) {
        for (const r of own) {
          stacked.push(rows[r]!);
          targets.push(right[r]!);
        }
        continue;
      }
      for (const [i, row] of reduced.rows.entries()) {
        const full: number[] = new Array<number>(width).fill(0);
        for (let k: number = 0; k < stored; k++) full[placed(k)] = row[k]!;
        stacked.push(full);
        targets.push(reduced.right[i]!);
      }
    }
    stackedRight = targets;
  }
  const compressed: IAutoMovieQrDesignReduction | null =
    stacked.length >= 2 * width ? reduceRecoveryDesign(stacked, stackedRight) : null;
  const solveRows: number[][] = compressed?.rows ?? stacked;
  const solveRight: readonly number[] = compressed?.right ?? stackedRight;
  const rank: IAutoMovieSingularDecomposition =
    decomposeRecoveryMatrix(solveRows, budget.maxSingularSweeps);
  const designRatio: number =
    rank.singularValues[width - 1]! / rank.singularValues[0]!;
  if (designRatio < minimumRatio)
    throw new RecoverySolverRefusal("singular", "camera-map: rank-degenerate local design");
  return { scales, rows, solveRows, solveRight, rank, designRatio };
}
