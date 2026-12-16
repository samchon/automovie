import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionDemand } from "../motion-compiler/demand/IMotionDemand";
import { HUMAN_FOOT_ROTATION_PITCH } from "../foot-support/HUMAN_FOOT_ROTATION_PITCH";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";

/**
 * Raise the heel over the ball (Perry and Burnfield, Gait Analysis, 2nd
 * ed., terminal stance). The floor contact is directly below the toe
 * joint. Rotating about the joint instead would slide the foot's pad.
 */
export function prepareFootworkRocker(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  demand: IMotionDemand,
): (
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  degrees: number,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const pitch: typeof HUMAN_FOOT_ROTATION_PITCH =
    demand.sample({ type: "owned", read: HUMAN_FOOT_ROTATION_PITCH }).read;
  const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
  return (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
    degrees: number,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    if (degrees === 0) return foot;
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      foot.rotation,
      pitch(degrees),
    );
    return {
      rotation,
      ankle: AutoMovieCoreVector3.add(
        foot.ankle,
        AutoMovieCoreVector3.subtract(
          AutoMovieCoreQuaternion.rotateVector(foot.rotation, ball),
          AutoMovieCoreQuaternion.rotateVector(rotation, ball),
        ),
      ),
    };
  };
}
