import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanBoneSurfaceFrame } from "./prepareHumanBoneSurfaceFrame";
import { prepareReferencePostureBone } from "./prepareReferencePostureBone";
import { readHumanBodySurfaceFrame } from "./readHumanBodySurfaceFrame";

/** Place a named body surface site on its posed supporting bone. */
export function prepareHumanPostureSiteFrame(
  body: IAutoMovieMotionHumanBody,
  site: string,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const frame: IAutoMovieHumanoidSurfaces.IFrame = readHumanBodySurfaceFrame(
    body,
    site,
  );
  const bone: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBone =
    prepareReferencePostureBone(body, frame.bone);
  const placedOn: (bone: IAutoMovieResolvedBone) => IAutoMovieRigidTransform =
    prepareHumanBoneSurfaceFrame(frame);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform =>
    placedOn(bone(posture));
}
