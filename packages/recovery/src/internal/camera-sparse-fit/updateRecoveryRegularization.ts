import type { IAutoMovieRecoveryRegularizationUpdate } from "@automovie/interface";

/**
 * Update damping after one selected step using its actual-to-predicted
 * decrease ratio.
 */
export function updateRecoveryRegularization(
  damping: number,
  actualDecrease: number,
  predictedDecrease: number | null,
): IAutoMovieRecoveryRegularizationUpdate {
  /*
   * React to one selected increment using its undamped computed agreement. The
   * multiplier is the unclamped reciprocal accepted-radius rule from Ceres
   * levenberg_marquardt_strategy.cc, blob
   * 9e25466e61e0cc6a2c1136131c48c841bd365fcc, lines162-168. Radius caps, diagonal
   * clamps and rejected-step rules are absent. Source:
   * https://ceres-solver.googlesource.com/ceres-solver/+/master/internal/ceres/levenberg_marquardt_strategy.cc
   * This rule alone supplies no standard LM or constrained convergence theorem.
   */
  if (damping <= 0)
    throw new Error(
      "camera-regularization: positive previous damping required",
    );
  const result: IAutoMovieRecoveryRegularizationUpdate = {
    supported: false,
    reason: "decrease-unsupported",
    previousDamping: damping,
    damping,
    actualDecrease: bounded(actualDecrease) ? actualDecrease : null,
    predictedDecrease:
      predictedDecrease !== null && bounded(predictedDecrease)
        ? predictedDecrease
        : null,
    ratio: null,
    factor: null,
  };
  if (
    result.actualDecrease === null ||
    result.actualDecrease <= 0 ||
    result.predictedDecrease === null ||
    result.predictedDecrease <= 0
  )
    return result;
  const ratio: number = result.actualDecrease / result.predictedDecrease;
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (ratio <= 0 || ratio === Infinity) {
    result.reason = "ratio-unsupported";
    return result;
  }
  result.ratio = ratio;
  const factor: number =
    ratio >= 1 ? 1 / 3 : Math.max(1 / 3, 1 - (2 * ratio - 1) ** 3);
  result.factor = factor;
  const next: number = damping * factor;
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (next <= 0 || next === Infinity) {
    result.reason = "damping-unsupported";
    return result;
  }
  result.supported = true;
  result.reason = "accepted-agreement";
  result.damping = next;
  return result;
}

/*
 * Whether a decrease is a number rather than an overflow.
 */
// Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
function bounded(value: number): boolean {
  return Math.abs(value) !== Infinity;
}
