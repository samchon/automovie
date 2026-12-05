import type { AutoMovieHumanSide } from "@automovie/interface";

export interface IFitError {
  part: string;
  ratio: number;
  detail?: string;
  toeSide?: AutoMovieHumanSide;
}
