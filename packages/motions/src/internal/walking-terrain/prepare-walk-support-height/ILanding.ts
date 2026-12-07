import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * A footfall's foot, the second it lands at and its residual lowering.
 */
export interface ILanding {
  side: AutoMovieHumanSide;
  time: number;
  lowering: number;
}
