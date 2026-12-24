/** Whether the error of a fit stays within the tolerance everywhere. */
export interface IRecoveryErrorVerdict {
  /** True only when every part has a bound at or below the tolerance. */
  accepted: boolean;

  /** The largest error read at a point, in millimetres. */
  sample: number;

  /** The largest bound among the parts within the tolerance. */
  bound: number;

  /**
   * Source parameters whose polynomial is too far from the source to decide.
   * The fit is neither accepted nor rejected until they are refined.
   */
  coarse: number[];
}
