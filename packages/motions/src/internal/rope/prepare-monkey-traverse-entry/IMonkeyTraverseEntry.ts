import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IEnteredStation } from "./IEnteredStation";

export interface IMonkeyTraverseEntry {
  hands: Record<AutoMovieHumanSide, IEnteredStation>;
  feet: Record<AutoMovieHumanSide, IEnteredStation>;
}
