/** The bed under the feet at one instant. */
export interface IBedState {
  /** Metres below the bed at rest. */
  readonly depth: number;

  /** Metres per second downward. */
  readonly speed: number;
}
