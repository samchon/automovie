import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

/**
 * One boundary sample's resolved bones by bone index; the boundary admission
 * has already refused a repeated or missing bone.
 */
export function softBodyBonesByIndex(
  bones: readonly IAutoMovieResolvedBone[],
): IAutoMovieResolvedBones {
  const indexed: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const bone of bones) indexed[BONE_INDEX[bone.bone]] = bone;
  return indexed;
}
