import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The index of a segment's bone.
 */
export function boneIndex(bone: string): number {
  return AutoMovieCoreBoneIndex[bone as AutoMovieHumanoidBone];
}
