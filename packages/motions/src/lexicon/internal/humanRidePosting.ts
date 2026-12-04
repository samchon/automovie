/*
 * The rising trot's posting.
 */
export namespace humanRidePosting {
  /*
   * How the strides are given.
   */
  export type Rising = IRisingPeriod | IRisingStrides;

  /*
   * The posting's readers.
   */
  export interface IPosting {
    /*
     * How far through a stride a second of the ride is.
     * Parameter t: Ride seconds.
     * Returns: 0 to 1; none without a stride there.
     */
    stride(t: number): number | undefined;

    /*
     * The seat's lift off the saddle at a second.
     * Parameter t: Ride seconds.
     * Returns: Metres.
     */
    lift(t: number): number;
  }

  /** The `kind: "period"` variant of `Rising`. */
  export interface IRisingPeriod {
    /*
     * By a stride time.
     */
    kind: "period";

    /*
     * The stride time, seconds.
     */
    duration: number;
  }

  /** The `kind: "strides"` variant of `Rising`. */
  export interface IRisingStrides {
    /*
     * Between the instants of a cue track.
     */
    kind: "strides";

    /*
     * The cue track's name.
     */
    cue: string;

    /*
     * Its instants, film seconds, sorted.
     */
    strides: readonly number[];
  }
}
