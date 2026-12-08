import type { AutoMovieHumanSide } from "@automovie/interface";

export interface ILowered {
  lowering: number;
  pitch(side: AutoMovieHumanSide): number;
}
