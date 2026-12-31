import type { IRates } from "./IRates";

/** A place in world axes that moves over a time. */
export interface IPlaceRates {
  /** Where it is at the begin. */
  readonly from: readonly number[];

  /** Where it is at the end. */
  readonly to: readonly number[];

  /** How fast it goes. */
  readonly goes: IRates;
}
