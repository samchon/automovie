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
export function prepareHumanSupportPatchPoint(
  body: IAutoMovieMotionHumanBody,
  contact: IAutoMovieMotionHumanContactWindow,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  const surface: IAutoMovieHumanoidSurfaces.IFrame = humanSupportPatchFrame(body, contact);
  const index: number = AutoMovieEngineBoneIndex[surface.bone];
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 =>
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
      surface,
      bones[index]!,
    ).point;
}
