import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { ARMS } from "./ARMS";
import { prepareArmSample } from "./prepareArmSample";

/**
 * Both arms' sample of the preceding support at a second.
 */
export function prepareSample(
  body: IAutoMovieMotionHumanBody,
  supported: IAutoMovieMotionHumanActionPlan,
): (t: number) => number[] {
  const select: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(ARMS);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, ARMS);
  const left: (bones: IAutoMovieResolvedBones) => number[] =
    prepareArmSample("left");
  const right: (bones: IAutoMovieResolvedBones) => number[] =
    prepareArmSample("right");
  return (t: number): number[] => {
    const bones: IAutoMovieResolvedBones = select.map(
      resolve(supported.posture(t)).pose,
    );
    return [...left(bones), ...right(bones)];
  };
}
