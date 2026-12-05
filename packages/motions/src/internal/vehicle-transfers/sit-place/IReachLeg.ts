import type { AutoMovieHumanSide } from "@automovie/interface";

/** One leg and the distances at which it places its ankle. */
export interface IReachLeg {
  side: AutoMovieHumanSide;
  band: readonly [number, number];
}
