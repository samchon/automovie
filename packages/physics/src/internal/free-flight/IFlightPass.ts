/** Two moving places at a second at which their distance may be least or greatest. */
export interface IFlightPass {
  /** The second. */
  readonly second: number;

  /** Metres between both. */
  readonly distance: number;

  /** Metres from the second place to the first one. */
  readonly offset: readonly [number, number, number];
}
