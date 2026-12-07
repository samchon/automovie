import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanFloorRestHeight } from "../floor-support/prepareHumanFloorRestHeight";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";

/**
 * The root height at which a posture rests on a level support: its lowest
 * collider touching the support frame's height, its limb goals set aside
 * so only its joint angles and attitude decide what touches.
 */
export function posePrepareRest(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IAutoMovieMotionHumanPose.IRest, "posture">,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const height: ReturnType<typeof prepareHumanFloorRestHeight> =
    prepareHumanFloorRestHeight(context.body);
  const floor: number = prepareHumanFrame(context, props.support)().at(0)
    .position.y;
  return (posture: IAutoMovieMotionHumanPosture): number =>
    height(posture) + floor;
}
