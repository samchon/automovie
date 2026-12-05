import type { IHandshakeOfferMeeting } from "./IHandshakeOfferMeeting";
import type { IHandshakeReachMiss } from "./IHandshakeReachMiss";

/**
 * A meeting tried: met, or missed on a bound.
 */
export type IHandshakeReachAttempt = IMet | IMissed;

/**
 * A meeting tried and met.
 */
interface IMet {
  success: true;
  meeting: IHandshakeOfferMeeting;
}

/**
 * A meeting tried and missed on a bound.
 */
interface IMissed {
  success: false;
  miss: IHandshakeReachMiss;
}
