/**
 * How far the points of a request can be from where the law alone would have brought them since its begin. One entry for each point.
 *
 * The distance from the next point takes what an error has along the line between both. So only what lies across that line is kept
 * from one step to the next, and the rest follows from the error of the next point.
 */
export interface ILagSum {
  /** Metres across the line at the end of the last step. */
  readonly across: Float64Array;

  /** The rate of that error and `rates` times the error itself, across the line, metres per second. */
  readonly quick: Float64Array;

  /** Radians per second at which the last step brought the point back. */
  readonly rates: Float64Array;

  /** Greatest metres in the last step. */
  readonly places: Float64Array;

  /** Greatest metres per second in it. */
  readonly speeds: Float64Array;

  /** Greatest metres per second squared in it. */
  readonly gains: Float64Array;

  /** Greatest metres per second by which the speed of the point can have jumped at the begin of it. */
  readonly shifts: Float64Array;
}
