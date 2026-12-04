import {
  AutoMovieEngineRigidTransform,
  type AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsFaceContactTypes,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HUMAN_MATERIAL_CONTACT_NORMAL } from "./HUMAN_MATERIAL_CONTACT_NORMAL";
import { prepareHumanCollidersPlaced } from "../../internal/collider-placement/prepareHumanCollidersPlaced";

/*
 * Bind the measured exterior and its finite receiving outline. A read
 * places the selected colliders in the current receiving frame.
 */
export function prepareHumanMaterialContactBody(
  body: IAutoMovieMotionHumanBody,
  names: readonly AutoMovieHumanoidBone[],
  contact: IContact,
): (
  bones: IAutoMovieResolvedBones,
  frame: IAutoMovieRigidTransform,
) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
  const placed = prepareHumanCollidersPlaced(body, names, ({ shapes }) =>
    shapes.map((shape): ReturnType<IContact> => {
      try {
        return contact(shape);
      } catch (error) {
        return (): never => {
          throw error;
        };
      }
    }),
  );
  return (bones, frame) => {
    const segments = placed(bones);
    if (segments.length === 0) return undefined;
    const relative = AutoMovieEngineRigidTransform.prepareRelative(frame);
    let best: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
    for (const { bone, pose, prepared } of segments) {
      const inFace: IAutoMovieRigidTransform = relative(pose);
      for (const query of prepared) {
        const candidate:
          | AutoMovieEnginePhysicsFaceContactTypes.IContact
          | undefined = query(inFace);
        if (
          candidate !== undefined &&
          (best === undefined || candidate.clearance < best.clearance)
        )
          best = { ...candidate, bone, normal: HUMAN_MATERIAL_CONTACT_NORMAL };
      }
    }
    return best;
  };
}

type IContact = ReturnType<
  typeof AutoMovieEnginePhysics.preparePhysicalShapeFaceContact
>;
