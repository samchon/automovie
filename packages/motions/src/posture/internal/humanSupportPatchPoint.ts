import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanSupportPatchFrame } from "./humanSupportPatchFrame";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";

/*
 * Place the touching surface's centre in world metres.
 */
export function humanSupportPatchPoint(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  contact: IAutoMovieMotionHumanContactWindow,
): IAutoMovieVector3 {
  const surface: IAutoMovieHumanoidSurfaces.IFrame = humanSupportPatchFrame(body, contact);
  return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
    surface,
    bones[AutoMovieEngineBoneIndex[surface.bone]]!,
  ).point;
}
