/** A passive contact with a bed, read on the clock of its deepest instant. */
export interface IBedContact {
  /** The greatest depth, metres below the bed at rest. */
  readonly depth: number;

  /** Seconds between the bed's rest level and the greatest depth. */
  readonly duration: number;

  /**
   * The mass at a time in seconds from the deepest instant, negative on the way
   * down. It is on the bed within `duration` of that instant.
   *
   * @returns Metres below the bed at rest, and metres per second downward.
   */
  at(second: number): { depth: number; speed: number };
}
