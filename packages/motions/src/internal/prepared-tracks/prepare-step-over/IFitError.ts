import type { AutoMovieHumanSide } from "@automovie/interface";

/** One fit term's ratio to its tolerance. */
export interface IFitError {
  part: string;
  ratio: number;
  detail?: string;
  toeSide?: AutoMovieHumanSide;
}
