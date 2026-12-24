/** A part of the source interval on which the error of a fit is enclosed. */
export interface IRecoveryErrorCell {
  /** The source parameter at the start. */
  start: number;

  /** The source parameter at the end. */
  end: number;

  /** The largest error read at a point of this part, in millimetres. */
  sample: number;

  /** A length that the error does not exceed anywhere on this part. */
  bound: number;

  /** What both leave out: the measured distance of the source polynomial. */
  residual: number;
}
