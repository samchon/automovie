import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One flight.
 */
export interface IHumanUnseatFlightFlight {
  /**
   * The root at the release.
   */
  origin: IAutoMovieVector3;

  /**
   * The root's velocity at the release.
   */
  velocity: IAutoMovieVector3;

  /**
   * The velocity the fall adds over `TAKE`.
   */
  push: IAutoMovieVector3;

  /**
   * Seconds from the release to the landing.
   */
  land: number;

  /**
   * The root at the landing.
   */
  landed: IAutoMovieVector3;

  /**
   * The root's level velocity on landing.
   */
  slide: IAutoMovieVector3;

  /**
   * Seconds from the landing until the slide stops.
   */
  stop: number;
}
