import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { prepareHumanMaterialContactFloorBones } from "./prepareHumanMaterialContactFloorBones";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * Bind actual Human exterior geometry against a horizontal unbounded floor.
 */
export function prepareHumanMaterialContactFloor(
  body: IAutoMovieMotionHumanBody,
  names: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
  height: number,
) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
  const bones: IHumanPoseBones = preparePoseBones(body, names);
  const resolve = prepareResolveHumanPosture(body);
  const read = prepareHumanMaterialContactFloorBones(body, names);
  return (posture, height) => read(bones(resolve(posture).pose), height);
}
