import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanMaterialContactSite } from "./IHumanMaterialContactSite";
import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { prepareHumanMaterialContactBody } from "./prepareHumanMaterialContactBody";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * Bind the shaped face and the body's collider demand before posing them.
 */
export function prepareHumanMaterialContactPosture(
  body: IAutoMovieMotionHumanBody,
  site: IHumanMaterialContactSite,
  names: readonly AutoMovieHumanoidBone[] = body.colliders.bones,
  contact: ReturnType<IHumanMaterialContactSite["prepareContact"]> = site.prepareContact(),
): (
  posture: IAutoMovieMotionHumanPosture,
  frame: IAutoMovieRigidTransform,
) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
  const bones: IHumanPoseBones = preparePoseBones(body, names);
  const material: ReturnType<typeof prepareHumanMaterialContactBody> =
    prepareHumanMaterialContactBody(body, names, contact);
  const resolve = prepareResolveHumanPosture(body);
  return (posture, frame) => material(bones(resolve(posture).pose), frame);
}
