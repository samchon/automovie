import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import type { ISprintSetChain } from "./ISprintSetChain";

/**
 * The set's chain and both feet in their blocks.
 */
export interface ISprintSetSolved {
  chain: ISprintSetChain;
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;
}
