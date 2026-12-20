import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One weight of a skinned particle: its bone's index, its share of the blend
 * and the particle's offset in the bone's frame at the bind, metres.
 */
export interface ISoftBodySkinBlendWeight {
  bone: number;
  weight: number;
  offset: IAutoMovieVector3;
}
