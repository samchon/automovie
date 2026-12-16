import type { IRecoveryPhotoBoardRay } from "./IRecoveryPhotoBoardRay";

/** Frozen forward samples and residuals for one candidate. */
export interface IRecoveryPhotoBoardTrial {
  /** Per-view retained rays in original anchor order. */
  readonly rays: readonly (readonly IRecoveryPhotoBoardRay[])[];

  /** Observed minus predicted x, y and squared normalized pair error per ray. */
  readonly residuals: readonly number[];

  /**
   * Cauchy objective in squared pixels.
   *
   * @minimum 0
   */
  readonly cost: number;

  /**
   * Worst retained error in pixels.
   *
   * @minimum 0
   */
  readonly maximumErrorPx: number;
}
