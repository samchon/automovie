import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IRecoveryDesignDirection } from "./IRecoveryDesignDirection";
import type { IRecoveryLeastSquaresStep } from "./IRecoveryLeastSquaresStep";

/**
 * Minimize ‖A z − b‖² + λ‖z‖² from the singular directions of A.
 *
 * For A = U Σ Vᵀ the coordinates of Vᵀ z decouple, and the i-th minimizer is
 * (uᵢᵀb) σᵢ / (σᵢ² + λ). A direction that the design leaves open does not move.
 *
 * @param scales Column lengths that the design was divided by. An unknown of
 *   length zero stays.
 * @param damping The value λ, not negative.
 * @returns The step in the original unknowns, its length in the normalized ones
 *   and the decrease of ‖A z − b‖² / 2 that the design predicts.
 */
export function solveRecoveryDampedStep(
  directions: readonly IRecoveryDesignDirection[],
  scales: readonly number[],
  damping: number,
): IRecoveryLeastSquaresStep<number[]> {
  const normalized: number[] = scales.map((): number => 0);
  let length: number = 0;
  let predicted: number = 0;
  for (const { vector, singular, pull } of directions) {
    if (singular === 0) continue;
    const coefficient: number = pull *
      (singular /
      (singular * singular +
      damping));
    length = AutoMovieGeometryMath.hypot(length, coefficient);
    // The model decreases by bᵀAz − ‖Az‖² / 2, one term for each direction.
    const change: number = singular * coefficient;
    predicted += change * (pull - change / 2);
    for (const [k, value] of vector.entries())
      normalized[k] = normalized[k]! + coefficient * value;
  }
  return {
    step: normalized.map((value: number, k: number): number =>
      scales[k] === 0 ? 0 : value / scales[k]!,
    ),
    length,
    predicted,
  };
}
