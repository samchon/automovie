/** Local derivatives of a single surveyed board site. */
export interface IRecoveryPhotoBoardProjection {
  /** Left rotation and additive translation columns. */
  readonly pose: readonly [number[], number[]];

  /** Log focal scales, skew, principal point and optionally Brown coefficients. */
  readonly lens: readonly [number[], number[]];
}
