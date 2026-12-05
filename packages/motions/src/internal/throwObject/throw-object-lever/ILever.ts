import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The lever at the release.
 */
export interface ILever {
  /**
   * Where the thrown prop leaves: the implement's working point at the
   * release, the held prop's origin without one, or the hand's grip for an
   * empty hand, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The launch velocity there, world metres per second.
   */
  velocity: IAutoMovieVector3;

  /**
   * The hand grip's velocity at the release, world metres per second.
   */
  hand: IAutoMovieVector3;

  /**
   * The lever's unit axis of turning, world.
   */
  axis: IAutoMovieVector3;

  /**
   * The lever's angular speed about `axis`, radians per second.
   */
  omega: number;

  /**
   * The hand's rotation a second count from the release within the carry.
   */
  rotation: (t: number) => IAutoMovieQuaternion;
}
