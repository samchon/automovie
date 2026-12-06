import type { IHandshakeReachMiss } from "./IHandshakeReachMiss";

/**
 * A meeting tried and missed on a bound.
 */
export interface IHandshakeReachMissed {
  /** Missed. */
  success: false;

  /** The bound missed. */
  miss: IHandshakeReachMiss;
}
