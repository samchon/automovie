/** The movement of a body over a time as a function of the second. */
export interface IFlightWay {
  /** First second. */
  readonly start: number;

  /** Last second. */
  readonly end: number;

  /** Rising seconds inside at which its rates jump. */
  readonly knots: readonly number[];

  /** Longest time that one stored cubic may take, seconds. Infinity where only the turning bounds it. */
  readonly step: number;

  /** Write its state of thirteen numbers. */
  readonly read: (second: number, out: Float64Array) => void;
}
