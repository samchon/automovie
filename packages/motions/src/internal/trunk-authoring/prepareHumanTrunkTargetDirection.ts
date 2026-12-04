import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunkTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/**
 * The way from the hips to a target's origin at a second, or away from it. The
 * hips' world point on a posture is the root plus the rest hips turned by the
 * posture's heading.
 */
export function prepareHumanTrunkTargetDirection(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionHumanTrunkTarget,
): (posture: IAutoMovieMotionHumanPosture, t: number) => IAutoMovieVector3 {
  const frame: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    target.target,
  )().at;
  const rest: IAutoMovieVector3 =
    context.body.rest[AutoMovieEngineBoneIndex.hips]!;
  const sign: number = target.away === true ? -1 : 1;
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        frame(t).position,
        AutoMovieEngineVector3.add(
          posture.root,
          AutoMovieEngineQuaternion.rotateVector(
            humanPostureHeading(posture),
            rest,
          ),
        ),
      ),
      sign,
    );
}
