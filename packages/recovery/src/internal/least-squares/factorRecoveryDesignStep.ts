import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapDesignFactor,
} from "@automovie/interface";

import { factorRecoveryMapDesign } from "../camera-sparse-fit/factorRecoveryMapDesign";
import type { IRecoveryDesignBlocks } from "./IRecoveryDesignBlocks";
import type { IRecoveryDesignDirection } from "./IRecoveryDesignDirection";
import type { IRecoveryDesignStep } from "./IRecoveryDesignStep";
import type { IRecoveryLeastSquaresStep } from "./IRecoveryLeastSquaresStep";
import { solveRecoveryDampedStep } from "./solveRecoveryDampedStep";

/**
 * Solve min ‖A z − b‖² + λ‖z‖² in column-normalized coordinates.
 *
 * One decomposition serves every damping. A left QR compression drops only
 * a constant orthogonal residual. Keep rank and gradient checks on the
 * undamped design. Never form the normal matrix.
 */
export function factorRecoveryDesignStep(
  design: {
    readonly rows: readonly (readonly number[])[];
    readonly right: readonly number[];
    readonly blocks?: IRecoveryDesignBlocks;
  },
  minimumRatio: number,
  budget: Pick<IAutoMovieRecoveryCameraMapBudget, "maxSingularSweeps">,
): IRecoveryDesignStep {
  const factor: IAutoMovieRecoveryMapDesignFactor =
    factorRecoveryMapDesign(
      design.rows,
      design.right,
      minimumRatio,
      budget,
      design.blocks,
    );
  const { rank, scales, rows, solveRight, designRatio } = factor;
  const width: number = scales.length;
  const directions: IRecoveryDesignDirection[] = [];
  let gradient: number = 0;
  for (let k: number = 0; k < width; k++) {
    let g: number = 0;
    for (let i: number = 0; i < rows.length; i++)
      g += rows[i]![k]! * design.right[i]!;
    gradient = Math.max(gradient, Math.abs(g));
    let dot: number = 0;
    for (let i: number = 0; i < solveRight.length; i++)
      dot += rank.leftColumns[k]![i]! * solveRight[i]!;
    directions.push({
      vector: rank.rightColumns[k]!,
      singular: rank.singularValues[k]!,
      pull: dot,
    });
  }
  function solve(damping: number): IRecoveryLeastSquaresStep<number[]> {
    return solveRecoveryDampedStep(directions, scales, damping);
  }
  // V diag(1 / sigma^2) V^T in normalized coordinates.
  function entry(a: number, b: number): number {
    return directions.reduce(
      (sum: number, { vector, singular }: IRecoveryDesignDirection): number =>
        sum + (vector[a]! / singular) * (vector[b]! / singular), 0,
    ) / scales[a]! / scales[b]!;
  }
  function covariance(): number[][] {
    return scales.map((_, a) => scales.map((_, b) => entry(a, b)));
  }
  function variances(count: number): number[] {
    return Array.from({ length: count }, (_, k) => entry(k, k));
  }
  return { gradient, designRatio, covariance, variances, solve };
}
