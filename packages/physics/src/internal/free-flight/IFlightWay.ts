/** The movement of a body over a time as a function of the second. */
export interface IFlightWay {
  /** First second. */
  readonly start: number;

  /** Last second. */
  readonly end: number;

  /** Seconds at which its forces jump. */
  readonly knots: readonly number[];

  /** Write its state of thirteen numbers. */
  readonly read: (second: number, out: Float64Array) => void;
}
