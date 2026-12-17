import type {
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Read the rigid world frame from a resolved bone. */
export function readPosedBoneRigidFrame(
  bone: IAutoMovieResolvedBone,
): IAutoMovieRigidTransform {
  return { position: bone.worldPosition, rotation: bone.worldRotation };
}
