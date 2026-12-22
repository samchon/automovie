import type { IBedState } from "./IBedState";

/** A stretch on the bed over which the legs work once. */
export interface IBedStroke {
  /** Seconds the stretch lasts. */
  readonly duration: number;

  /** Metres by which the legs bring the mass centre nearer the feet at most. Negative legs reach. */
  readonly crouch: number;

  /**
   * The bed and the legs at a time in seconds from the start: the bed's state
   * under the feet, and the metres and metres per second of the crouch.
   */
  at(second: number): { bed: IBedState; crouch: number; speed: number };
}
