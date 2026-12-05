import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Each ankle's sill crossing, world metres.
 */
export type IAdmitCarExitSillAnkles = Record<AutoMovieHumanSide, IAutoMovieVector3>;
