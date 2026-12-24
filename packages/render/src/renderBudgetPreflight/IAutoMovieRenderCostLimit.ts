/** The most a production lets one cost of its pictures be. */
export interface IAutoMovieRenderCostLimit {
  /** Name of the limited cost. */
  readonly cost: string;

  /**
   * Largest value that is still inside.
   *
   * @minimum 0
   */
  readonly maximum: number;

  /**
   * Share of the pictures that must keep the limit, one when absent. A time
   * usually states less, since single pictures wait for other work.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly share?: number;

  /** Whether a picture over the limit stops a delivery. It does not when absent. */
  readonly blocks?: boolean;
}
