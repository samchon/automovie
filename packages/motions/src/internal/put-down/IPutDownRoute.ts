import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Seat-relative waypoint offsets in world metres, in travel order.
 */
export interface IPutDownRoute {
  /**
   * Optional stops before the compulsory aperture.
   */
  approach: readonly IAutoMovieVector3[];
  /**
   * Optional stops between the aperture and seat.
   */
  insertion: readonly IAutoMovieVector3[];
}
