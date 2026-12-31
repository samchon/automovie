/** The cubic way over a span of the places at which points would hang, three numbers for each point. */
export interface ILagCourse {
  /** Metres at its begin. */
  readonly from: Float64Array;

  /** Metres at its end. */
  readonly to: Float64Array;

  /** Metres per second at its begin. */
  readonly speeds: Float64Array;

  /** Metres per second squared at its begin. */
  readonly gains: Float64Array;

  /** Metres per second cubed all over it. */
  readonly jerks: Float64Array;

  /** Radians per second at which each point that follows comes back to that way. One number each, in their order. */
  readonly rates: Float64Array;

  /** Metres per second of the points that links hold, at its begin. */
  readonly leads: Float64Array;

  /** The same at its end. */
  readonly leaves: Float64Array;
}
