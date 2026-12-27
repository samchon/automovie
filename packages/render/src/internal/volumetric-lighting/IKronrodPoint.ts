/** One point of a rule that sums a function over [0, 1]. */
export interface IKronrodPoint {
  /** The place of the point. */
  readonly at: number;

  /** Its share in the sum. */
  readonly weight: number;

  /** Its share in the rougher sum over some of the same points, or zero. */
  readonly rough: number;
}
