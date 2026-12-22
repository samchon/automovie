import type { IBedSpringLoad } from "./IBedSpringLoad";

/** A bout of bounces from standing to standing on a sprung bed. */
export interface IBedBoutProps {
  /** The body and the bed. */
  readonly load: IBedSpringLoad;

  /** Metres of apex height the legs add at each contact, and the height of the first flight. */
  readonly push: number;

  /** The share of the last apex height that a contact returns. */
  readonly keep: number;

  /** Metres of apex height at which the build-up stops. */
  readonly apex: number;

  /**
   * How many flights.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly count: number;
}
