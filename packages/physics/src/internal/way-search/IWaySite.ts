/** The place beside which another way is looked for. */
export interface IWaySite {
  /** Place of the pair in the list of the search. */
  readonly index: number;
  /** Share of the interval. */
  readonly share: number;
  /** The point of each side that is in breach, in the frame of its link. */
  readonly points: Float64Array;
  /** From the first point to the second one on the declared way, in the world. */
  readonly between: Float64Array;
  /** Two directions square to the motion of the second point against the first one. */
  readonly directions: readonly [Float64Array, Float64Array];
  /** Metres by which the points are shifted against each other at most. */
  readonly extent: number;
  /** Least and greatest departure of each freedom there. */
  readonly room: Float64Array;
  /**
   * A departure that leaves both shifts as they are, in metres for each radian or metre
   * of a freedom, or `null` where only the shifts are asked.
   */
  readonly free: Float64Array | null;
}
