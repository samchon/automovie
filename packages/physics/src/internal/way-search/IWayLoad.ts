/** Where the third derivative of a departure jumps. */
export interface IWayLoad {
  /** Share of the interval. */
  readonly share: number;
  /** By how much for each freedom. */
  readonly jump: Float64Array;
}
