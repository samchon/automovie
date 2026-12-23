/** One polynomial interval of a planar source curve. */
export interface IRecoveryCurveSpan {
  /** The source parameter at the start. */
  start: number;

  /** The source parameter at the end. */
  end: number;

  /** Bernstein coefficients of X over the interval, in millimetres. */
  x: number[];

  /** Bernstein coefficients of Y, as many as of X. */
  y: number[];

  /**
   * The measured distance between the source and this polynomial, in
   * millimetres; zero when the source declares the degree.
   */
  residual: number;
}
