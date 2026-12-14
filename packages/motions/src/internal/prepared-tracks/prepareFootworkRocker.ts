import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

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
): (
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  degrees: number,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
  return (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
    degrees: number,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    if (degrees === 0) return foot;
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      foot.rotation,
      HUMAN_FOOT_ROTATION_PITCH(degrees),
    );
    return {
      rotation,
      ankle: AutoMovieEngineVector3.add(
        foot.ankle,
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineQuaternion.rotateVector(foot.rotation, ball),
          AutoMovieEngineQuaternion.rotateVector(rotation, ball),
        ),
      ),
    };
  };
}
