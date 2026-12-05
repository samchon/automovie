import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/**
 * A pose's bones from the few posed here, each at its bone's index.
 */
export function listResolvedBones(
  bones: readonly IAutoMovieResolvedBone[],
): IAutoMovieResolvedBones {
  const out: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const bone of bones) out[AutoMovieEngineBoneIndex[bone.bone]] = bone;
  return out;
}
