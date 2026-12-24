/** Pieces of cubics through forces over time. */
export interface IForceFit {
  /** Seconds of the knots, one more than there are pieces. */
  readonly times: readonly number[];

  /** Four coefficients for each number of each piece. */
  readonly coefficients: readonly Float64Array[];

  /** The worst piece that misses the forces by more than is allowed, or `null` for none. */
  readonly miss: IForceFit.IMiss | null;
}
export namespace IForceFit {
  /** How far a piece misses. */
  export interface IMiss {
    /** Where it begins. */
    readonly second: number;

    /** Its error as a multiple of what is allowed. */
    readonly error: number;
  }
}
