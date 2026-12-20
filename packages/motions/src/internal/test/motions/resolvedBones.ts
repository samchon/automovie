import { AutoMovieGeometryBoneIndex, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Typed displayed bones for a unit test of a reader of joint centres: each
 * named bone at its world point, every bone turned by one rotation, local and
 * world alike, as a reader sees a rig it does not walk.
 *
 * @param points Each bone's world point in metres.
 * @param rotation Every bone's world rotation; the identity when absent.
 * @returns The bones at their canonical slots.
 */
export function resolvedBones(
  points: readonly (readonly [AutoMovieHumanoidBone, IAutoMovieVector3])[],
  rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity(),
): IAutoMovieResolvedBones {
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const [bone, at] of points)
    bones[AutoMovieGeometryBoneIndex[bone]] = {
      bone,
      localRotation: rotation,
      worldPosition: at,
      worldRotation: rotation,
    };
  return bones;
}
