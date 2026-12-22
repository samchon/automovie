import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapDesignFactor,
  IAutoMovieRecoveryMapDesignFit,
  IAutoMovieSingularDecomposition,
  IAutoMovieSingularMatrixBudget,
} from "@automovie/interface";

import { factorRecoveryMapDesign } from "./factorRecoveryMapDesign";

/**
 * Solve the caller's original least-squares rows for one camera-coordinate
 * step.
 */
export function solveRecoveryMapDesign(
  design: readonly (readonly number[])[],
  right: readonly number[],
  minimumRatio: number,
  damping: number,
  budget: Pick<IAutoMovieRecoveryCameraMapBudget, "maxSingularSweeps" | "maxLinearEntries">,
): IAutoMovieRecoveryMapDesignFit {
  if (damping < 0)
    throw new Error(
      "camera-map: inadmissible local design dimensions or damping",
    );
  const factor: IAutoMovieRecoveryMapDesignFactor = factorRecoveryMapDesign(
    design,
    right,
    minimumRatio,
    budget,
  );
  const width: number = factor.scales.length;
  const scales: number[] = factor.scales;
  const rows: number[][] = factor.rows;
  const solveRows: number[][] = factor.solveRows;
  const solveRight: readonly number[] = factor.solveRight;
  const rank: IAutoMovieRecoveryMapDesignFactor["rank"] = factor.rank;
  const designRatio: number = factor.designRatio;
  const options: IAutoMovieSingularMatrixBudget = {
    maxEntries: budget.maxLinearEntries,
    maxSweeps: budget.maxSingularSweeps,
    orthogonalityTolerance: 1e-12,
  };
  let gradient: number = 0;
  const rowCount: number = rows.length;
  for (let column: number = 0; column < width; column++) {
    let sum: number = 0;
    for (let at: number = 0; at < rowCount; at++)
      sum += rows[at]![column]! * right[at]!;
    const absSum: number = Math.abs(sum);
    if (absSum > gradient) gradient = absSum;
  }
  const augmented: number[][] = solveRows.slice();
  if (damping > 0) {
    const rootDamping: number = Math.sqrt(damping);
    for (let row: number = 0; row < width; row++) {
      const diag: number[] = new Array<number>(width).fill(0);
      diag[row] = rootDamping;
      augmented.push(diag);
    }
  }
  const factors: IAutoMovieSingularDecomposition =
    damping === 0
      ? rank
      : AutoMovieGeometryMath.decomposeSingularMatrix(augmented, options);
  const step: number[] = new Array<number>(width).fill(0);
  const solveRightLen: number = solveRight.length;
  for (let component: number = 0; component < width; component++) {
    const leftCol: readonly number[] = factors.leftColumns[component]!;
    let dot: number = 0;
    for (let at: number = 0; at < solveRightLen; at++)
      dot += leftCol[at]! * solveRight[at]!;
    const coefficient: number = dot / factors.singularValues[component]!;
    const rightCol: readonly number[] = factors.rightColumns[component]!;
    for (let at: number = 0; at < width; at++)
      step[at] = step[at]! + (coefficient * rightCol[at]!) / scales[at]!;
  }
  return { step, designRatio, gradient };
}
