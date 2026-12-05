import type { IAutoMovieMotionHumanSeatedReach } from "@automovie/interface";
import type { IHandshakeOfferMeeting } from "./IHandshakeOfferMeeting";

/**
 * What one partner reads of the meeting: the point with its own finger line,
 * and how far its trunk leans to reach the point.
 */
export interface IHandshakeMeetingRead {
  /**
   * The point and this partner's finger line, world.
   */
  meeting: IHandshakeOfferMeeting;

  /**
   * The trunk's forward lean, a share of its seated joints' rooms
   * (`HumanSeatedReach.need`); none standing.
   */
  lean: IReadLean;
}

/**
 * The record of `IReadLean`'s site.
 */
type IReadLean = {
  share: number;
  joints: IAutoMovieMotionHumanSeatedReach.IJoint[];
};
