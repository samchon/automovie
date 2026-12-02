import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanCollidersPlaced } from "./prepareHumanCollidersPlaced";
import { AutoMovieEnginePhysics, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type { AutoMovieEnginePhysicsFaceContactTypes } from "@automovie/engine";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "./HUMAN_MATERIAL_CONTACT_NORMAL";

/*
 * Bind the body exterior once. The read places only the selected colliders
 * and returns the lowest eligible contact in the displayed receiving frame.
 */
export function prepareHumanMaterialContactBody(
  body: IAutoMovieMotionHumanBody,
  names: readonly AutoMovieHumanoidBone[],
): (
  bones: IAutoMovieResolvedBones,
  face: IHumanMaterialContactFace,
) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
  const placed: ( bones: IAutoMovieResolvedBones, ) => IHumanColliderPlacementPlaced[] =
    prepareHumanCollidersPlaced(body, names);
  return (bones, face) => {
    let best: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
    const query: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalShapeFaceContact
    > =
      face.query ??
      AutoMovieEnginePhysics.preparePhysicalShapeFaceContact(
        face.frame,
        face.outline,
      );
    for (const segment of placed(bones)) {
      const pose: IAutoMovieRigidTransform =
        face.query === undefined
          ? segment.pose
          : AutoMovieEngineRigidTransform.relative(face.frame, segment.pose);
      for (const shape of segment.shapes) {
        const candidate: AutoMovieEnginePhysicsFaceContactTypes.IContact | undefined = query(shape)(pose);
        if (
          candidate !== undefined &&
          (best === undefined || candidate.clearance < best.clearance)
        )
          best = { ...candidate, bone: segment.bone, normal: HUMAN_MATERIAL_CONTACT_NORMAL };
      }
    }
    return best;
  };
}
