/**
 * Sampled radial correspondence along one ray from the tangent intersection.
 */
export interface IRecoveryAhnSample {
  readonly u: number;
  readonly apex: number;
  readonly scale: number;
  readonly idealWeight: number;
}
