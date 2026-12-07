import type { IHandshakeReachMet } from "./IHandshakeReachMet";
import type { IHandshakeReachMissed } from "./IHandshakeReachMissed";

/**
 * A meeting tried: met, or missed on a bound.
 */
export type IHandshakeReachAttempt = IHandshakeReachMet | IHandshakeReachMissed;
