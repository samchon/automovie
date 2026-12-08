import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";

/**
 * Where a posture puts the two hip joints: they follow from its root, its
 * heading and its pelvis joint alone, so no other joint is posed.
 */
export function posePrepareHips(
  context: IAutoMovieMotionHumanActionContext,
): (
  posture: IAutoMovieMotionHumanPosture,
) => Record<AutoMovieHumanSide, IAutoMovieVector3> {
  const hips: ReturnType<typeof prepareHipJoints> = prepareHipJoints(
    context.body,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): Record<AutoMovieHumanSide, IAutoMovieVector3> =>
    hips(posture.root, humanPostureHeading(posture), posture.joints.hips);
}
