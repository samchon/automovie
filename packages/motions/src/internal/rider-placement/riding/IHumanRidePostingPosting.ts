/**
 * The posting's readers.
 */
export interface IHumanRidePostingPosting {
  /**
   * How far through a stride a second of the ride is.
   * Parameter t: Ride seconds.
   * Returns: 0 to 1; none without a stride there.
   */
  stride(t: number): number | undefined;

  /**
   * The seat's lift off the saddle at a second.
   * Parameter t: Ride seconds.
   * Returns: Metres.
   */
  lift(t: number): number;
}
