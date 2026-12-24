/** Numbers that change by a law of their own values. */
export interface ISystem {
  /** First second. */
  readonly start: number;

  /** Last second. */
  readonly end: number;

  /** The numbers at the begin. */
  readonly state: Float64Array;

  /** Rising seconds inside at which the law jumps. */
  readonly knots: readonly number[];

  /** Write the rate of each number. At a knot it is that of the later side. */
  readonly rate: (
    second: number,
    state: Float64Array,
    out: Float64Array,
  ) => void;

  /** The error of a step as a multiple of what is allowed over that length. */
  readonly error: (
    miss: Float64Array,
    seconds: number,
    state: Float64Array,
  ) => number;

  /** Longest step from here, or 0 to end here. Absent, any. */
  readonly limit?: (
    second: number,
    state: Float64Array,
    rate: Float64Array,
  ) => number;
}
export namespace ISystem {
  /** Its numbers over time. */
  export interface IPath {
    /** Last second that was reached. */
    readonly end: number;

    /** Whether the steps were enough. */
    readonly done: boolean;

    /** Write the numbers at a second. */
    readonly read: (second: number, out: Float64Array) => void;
  }
}
