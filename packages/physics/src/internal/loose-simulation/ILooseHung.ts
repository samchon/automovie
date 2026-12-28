/** Where all points would hang at a second. */
export interface ILooseHung {
  /** Metres, three numbers for each point of the request. */
  readonly places: Float64Array;

  /** Radians per second at which each point that follows comes back there, in their order. */
  readonly rates: Float64Array;
}
