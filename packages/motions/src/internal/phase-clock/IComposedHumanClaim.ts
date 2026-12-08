import type { IAutoMovieMotionHumanPrimitive } from "@automovie/interface";

/**
 * A primitive as the composition orders it: its place in the list, the mask of
 * its claimed channels and its rank.
 */
export interface IComposedHumanClaim {
  primitive: IAutoMovieMotionHumanPrimitive;
  place: number;
  claim: number;
  rank: number;
}
