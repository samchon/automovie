import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Where and along what line two hands meet.
 */
export interface IHandshakeOfferMeeting {
  /**
   * The meeting point of the two palm sockets, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * Where the first partner's fingers point before either hand turns in its
   * palm's plane, world unit vector; the second partner's point the opposite
   * way.
   */
  fingers: IAutoMovieVector3;
}
