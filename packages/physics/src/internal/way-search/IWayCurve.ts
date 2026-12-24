import type { IWayLoad } from "./IWayLoad";

/**
 * Departures over the shares `t` of the interval, each one
 * `square t² + cube t³ + sum of jump (t - share)³ / 6` over the loads before `t`.
 */
export interface IWayCurve {
  /** Rising by their shares. */
  readonly loads: readonly IWayLoad[];
  readonly square: Float64Array;
  readonly cube: Float64Array;
  /** Sum of the costs times the integrals of the squared second derivatives. */
  readonly measure: number;
}
