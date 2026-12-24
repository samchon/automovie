/** Pieces of cubics through forces over time. */
export interface IForceFit {
  /** Seconds of the knots, one more than there are pieces. */
  readonly times: readonly number[];

  /** Four coefficients for each number of each piece. */
  readonly coefficients: readonly Float64Array[];
}
export namespace IForceFit {
  /** Why no pieces were found. */
  export interface IFault {
    /** Whether the pieces became too short or too many. */
    readonly kind: "undecided" | "budget";

    /** Where. */
    readonly second: number;

    /** The error that remained, as a multiple of what is allowed. */
    readonly error: number;
  }
}
