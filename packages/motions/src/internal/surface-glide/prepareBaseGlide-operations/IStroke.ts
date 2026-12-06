import type { AutoMovieHumanSide } from "@automovie/interface";

export interface IStroke {
  side: AutoMovieHumanSide;
  start: number;
  middle: number;
  end: number;
  outRate: number;
  returnRate: number;
}
