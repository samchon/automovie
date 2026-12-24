/** What the departure has to reach at one instant: `slope · departure >= least`. */
export interface IWayCondition {
  /** Share of the interval, within 0 and 1. */
  readonly share: number;
  /** One number for each freedom. */
  readonly slope: Float64Array;
  readonly least: number;
}
