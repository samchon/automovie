/*
 * The ride grip's timing.
 */
export namespace humanRideGripTiming {
  /*
   * The grip's ratios and closure.
   */
  export interface ITiming {
    /*
     * The ratio the grip is acquired at.
     */
    on: number;

    /*
     * The ratio it is released from.
     */
    off: number;

    /*
     * The fingers' closure at a second.
     * Parameter t: Seconds into the overlay, clamped by the caller.
     * Returns: The closure's ratio, 0 open to 1 closed.
     */
    closure(t: number): number;
  }
}
