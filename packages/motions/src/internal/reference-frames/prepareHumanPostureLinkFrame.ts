import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareReferencePostureBone } from "./prepareReferencePostureBone";
import { readPosedBoneRigidFrame } from "./readPosedBoneRigidFrame";

/** Read a named posed link as a world transform. */
export function prepareHumanPostureLinkFrame(
  body: IAutoMovieMotionHumanBody,
  link: AutoMovieHumanoidBone,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const bone: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBone =
    prepareReferencePostureBone(body, link);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform =>
    readPosedBoneRigidFrame(bone(posture));
}
