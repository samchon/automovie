import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanSupportPatchFrame } from "./humanSupportPatchFrame";

/**
 * Place the touching surface's centre in world metres.
 */
export function prepareHumanSupportPatchPoint(
  body: IAutoMovieMotionHumanBody,
  contact: IAutoMovieMotionHumanContactWindow,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  const surface: IAutoMovieHumanoidSurfaces.IFrame = humanSupportPatchFrame(
    body,
    contact,
  );
  const index: number = AutoMovieCoreBoneIndex[surface.bone];
  const place = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    surface,
  );
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 =>
    place(bones[index]!).point;
}
