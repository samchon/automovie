import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";

/** Prepare a foot pivot around its placed ball, keeping the ball fixed. */
export function prepareStrikingFootPivot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  turn: number,
  raise: number,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const local: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "ball",
  )();
  return (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
    turn: number,
    raise: number,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    if (turn === 0 && raise === 0) return { ...foot };
    const ball: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      foot.ankle,
      AutoMovieEngineQuaternion.rotateVector(foot.rotation, local),
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      HumanFootRotation(turn, 0),
      AutoMovieEngineQuaternion.multiply(
        foot.rotation,
        HumanFootRotation(0, -raise),
      ),
    );
    return {
      ankle: AutoMovieEngineVector3.subtract(
        ball,
        AutoMovieEngineQuaternion.rotateVector(rotation, local),
      ),
      rotation,
    };
  };
}
