/** How far a cubic through both ends and both thirds of a time can miss a value. */
export interface IRateMiss {
  /** What its fourth rate allows. It goes down with the fourth power of the time. */
  readonly smooth: number;

  /** What its rest allows. It goes down no faster than the rest does. */
  readonly rough: number;

  /** Greatest departure from the chord through the two readings, when known. */
  readonly chord?: number;

  /** Greatest magnitude relative to the allowed error, for a piece that vanishes. */
  readonly magnitude?: number;
}
