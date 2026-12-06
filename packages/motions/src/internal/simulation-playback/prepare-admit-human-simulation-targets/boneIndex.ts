import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The index of a segment's bone.
 */
export function boneIndex(bone: string): number {
  return AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone];
}
