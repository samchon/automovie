import type { IHandshakeOfferMeeting } from "./IHandshakeOfferMeeting";

/**
 * A meeting tried and met.
 */
export interface IHandshakeReachMet {
  /** Met. */
  success: true;

  /** Where and how the hands meet. */
  meeting: IHandshakeOfferMeeting;
}
