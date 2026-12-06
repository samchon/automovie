import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * One hand and whether it has an armrest.
 */
export interface IBraced {
  side: AutoMovieHumanSide;
  braced: boolean;
}
