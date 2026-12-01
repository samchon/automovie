import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieMotionHumanContactWindow, IAutoMovieVector3, IAutoMovieHumanoidSurfaces } from "@automovie/interface";
import { humanSupportPatchFrame } from "./humanSupportPatchFrame";
import { AutoMovieEngineKinematics } from "@automovie/engine";

/*
 * Place the touching surface's centre in world metres.
 */
export function humanSupportPatchPoint(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  contact: IAutoMovieMotionHumanContactWindow,
): IAutoMovieVector3 {
  const surface: IAutoMovieHumanoidSurfaces.IFrame = humanSupportPatchFrame(body, contact);
  return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
    surface,
    bones.get(surface.bone)!,
  ).point;
}
