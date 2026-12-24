import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapDesignFactor,
} from "@automovie/interface";

import { factorRecoveryMapDesign } from "../camera-sparse-fit/factorRecoveryMapDesign";
import type { IRecoveryDesignStep } from "./IRecoveryDesignStep";
import type { IRecoveryLeastSquaresStep } from "./IRecoveryLeastSquaresStep";

/**
 * Solve min ‖A z − b‖² + λ‖z‖² in column-normalized coordinates.
 *
 * For A = U Σ Vᵀ, rotate z to Vᵀ z. The coordinates decouple and the
 * i-th minimizer is (uᵢᵀb) σᵢ / (σᵢ² + λ). A left QR compression
 * drops only a constant orthogonal residual. Keep rank and gradient
 * checks on the undamped design. Never form the normal matrix.
 */
export function factorRecoveryDesignStep(
  design: { readonly rows: readonly (readonly number[])[]; readonly right: readonly number[] },
  minimumRatio: number,
  budget: Pick<IAutoMovieRecoveryCameraMapBudget, "maxSingularSweeps">,
): IRecoveryDesignStep {
  const factor: IAutoMovieRecoveryMapDesignFactor =
    factorRecoveryMapDesign(design.rows, design.right, minimumRatio, budget);
  const { rank, scales, rows, solveRight, designRatio } = factor;
  const width: number = scales.length;
  const projected: number[] = [];
  let gradient: number = 0;
  for (let k: number = 0; k < width; k++) {
    let g: number = 0;
    for (let i: number = 0; i < rows.length; i++)
      g += rows[i]![k]! * design.right[i]!;
    gradient = Math.max(gradient, Math.abs(g));
    let dot: number = 0;
    for (let i: number = 0; i < solveRight.length; i++)
      dot += rank.leftColumns[k]![i]! * solveRight[i]!;
    projected.push(dot);
  }
  function solve(damping: number): IRecoveryLeastSquaresStep<number[]> {
    const step: number[] = new Array<number>(width).fill(0);
    let length: number = 0;
    let predicted: number = 0;
    for (let i: number = 0; i < width; i++) {
      const sigma: number = rank.singularValues[i]!;
      const coefficient: number = projected[i]! *
        (sigma /
        (sigma * sigma +
        damping));
      length = Math.hypot(length, coefficient);
      // The model decreases by bᵀAz - ‖Az‖² / 2, one term for each direction.
      const change: number = sigma * coefficient;
      predicted += change * (projected[i]! - change / 2);
      for (let j: number = 0; j < width; j++)
        step[j] = step[j]! + coefficient * rank.rightColumns[i]![j]!;
    }
    for (let j: number = 0; j < width; j++) step[j] = step[j]! / scales[j]!;
    return { step, length, predicted };
  }
  // The covariance is V diag(1 / sigma^2) V^T in normalized coordinates.
  const unitDeviations: number[] = scales.map((
    scale: number,
    k: number,
  ): number =>
    Math.hypot(...rank.singularValues.map((sigma: number, i: number): number => rank.rightColumns[i]![k]! / sigma)) / scale,
  );
  return { gradient, designRatio, unitDeviations, solve };
}
