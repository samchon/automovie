/** What the law of a point has beside the cubic and the one rate with which a step solves it. */
export interface ILagNoise {
  /** Metres by which the place where it hangs can leave the cubic. */
  readonly place: number;

  /** Metres per second by which the speed of that place can. */
  readonly speed: number;

  /** By how much the square of the rate can differ, per second squared. */
  readonly drift: number;
}
