import type { IAutoMovieRecoveryRegularizationUpdate } from "@automovie/interface";

/**
 * Update damping from one selected step's actual-to-predicted decrease.
 *
 * The multiplier is the reciprocal of Ceres's accepted-step radius rule,
 * `max(1/3, 1 - (2 * ratio - 1)^3)`, unclamped. Radius caps, diagonal clamps
 * and rejected-step rules are absent, so the rule alone carries no
 * Levenberg-Marquardt or constrained convergence theorem.
 *
 * @reference [Ceres Solver](https://github.com/ceres-solver/ceres-solver): the radius
 * after an accepted step
 * @param damping The previous damping.
 * @param actualDecrease The step's computed objective decrease.
 * @param predictedDecrease The undamped model's predicted decrease, or `null`
 *   when none was computed.
 * @returns The new damping with its ratio and factor, or the previous damping
 *   with the reason no update is supported.
 * @throws When the previous damping is not positive.
 */
export function updateRecoveryRegularization(
  damping: number,
  actualDecrease: number,
  predictedDecrease: number | null,
): IAutoMovieRecoveryRegularizationUpdate {
  if (damping > 0 && damping < Infinity) {
    // Finite positive previous damping.
  } else {
    throw new Error(
      "camera-regularization: positive previous damping required",
    );
  }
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
    result.actualDecrease !== null &&
    result.actualDecrease > 0 &&
    result.predictedDecrease !== null &&
    result.predictedDecrease > 0
  ) {
    // Both decreases are finite and positive.
  } else return result;
  const ratio: number = result.actualDecrease / result.predictedDecrease;
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (ratio > 0 && ratio < Infinity) {
    // Finite positive agreement ratio.
  } else {
    result.reason = "ratio-unsupported";
    return result;
  }
  result.ratio = ratio;
  const delta: number = 2 * ratio - 1;
  const factor: number =
    ratio >= 1 ? 1 / 3 : Math.max(1 / 3, 1 - delta * delta * delta);
  result.factor = factor;
  const next: number = damping * factor;
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (next > 0 && next < Infinity) {
    result.supported = true;
    result.reason = "accepted-agreement";
    result.damping = next;
    return result;
  }
  result.reason = "damping-unsupported";
  return result;
}

/** Whether a decrease is a finite real number rather than an overflow. */
// Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
function bounded(value: number): boolean {
  return value > -Infinity && value < Infinity;
}
