import type { IAutoMovieVector3 } from "@automovie/interface";

export namespace wireFlightRoute {
  /*
   * A route sampled by arc length.
   */
  export interface IRoute {
    /*
     * Each authored point's distance along the route, metres.
     */
    lengths: number[];

    /*
     * The route's whole length, metres.
     */
    total: number;

    /*
     * The point at a distance along the route, world metres.
     */
    at(distance: number): IAutoMovieVector3;
  }

  /*
   * Chord samples per curve segment for its arc-length table.
   */
  export const SAMPLES: number = 48;
}
