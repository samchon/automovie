/** Pieces of cubics through forces over time. */
export interface IForceFit {
  /** Seconds of the knots, one more than there are pieces. */
  readonly times: readonly number[];

  /** Four coefficients for each number of each piece. */
  readonly coefficients: readonly Float64Array[];

  /** The seconds at which the forces of the pieces were read, rising, so close that a cubic fits between them. */
  readonly marks: readonly number[];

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
