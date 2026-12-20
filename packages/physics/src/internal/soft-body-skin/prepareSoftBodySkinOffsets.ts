import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkeletonBonesOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSoftSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISoftBodySkinBindWeight } from "./ISoftBodySkinBindWeight";

const inverseQuaternion = AutoMovieGeometryQuaternion.inverse;
const rotateVectorQuaternion = AutoMovieGeometryQuaternion.rotateVector;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

/**
 * Prepare a skin's bind. It carries each skinned particle's rest position
 * into the frame of every bone it is weighted to at the bind. The offsets
 * follow skin order, particles then their weights, three coordinates each.
 *
 * This is the inverse bind of Jolt Physics' (MIT)
 * `SoftBodySharedSettings::InvBind`: Jolt stores each joint's inverse bind
 * matrix, and AutoMovie's bind is the skin actor's resolved bones at step 0, so
 * the bone-local offset q0^-1 (rest - t0) of every weight is fixed once per
 * solve. The bones are rigid frames, so a skinned position never scales.
 */
export function prepareSoftBodySkinOffsets(
  rest: ArrayLike<number>,
  skin: IAutoMovieSoftSkin,
): (bind: IAutoMovieResolvedBones) => number[] {
  const weights: ISoftBodySkinBindWeight[] = skin.particles.flatMap(
    (entry: IAutoMovieSoftSkin.IParticle): ISoftBodySkinBindWeight[] => {
      const at: number = entry.particle * 3;
      const point: IAutoMovieVector3 = {
        x: rest[at],
        y: rest[at + 1],
        z: rest[at + 2],
      };
      return entry.weights.map(
        (weight: IAutoMovieSoftSkin.IWeight): ISoftBodySkinBindWeight => ({
          bone: BONE_INDEX[weight.bone],
          rest: point,
        }),
      );
    },
  );
  return (bind: IAutoMovieResolvedBones): number[] =>
    weights.flatMap((weight: ISoftBodySkinBindWeight): number[] => {
      const bone: IAutoMovieResolvedBone = bind[weight.bone]!;
      const local: IAutoMovieVector3 = rotateVectorQuaternion(
        inverseQuaternion(bone.worldRotation),
        {
          x: weight.rest.x - bone.worldPosition.x,
          y: weight.rest.y - bone.worldPosition.y,
          z: weight.rest.z - bone.worldPosition.z,
        },
      );
      return [local.x, local.y, local.z];
    });
}
