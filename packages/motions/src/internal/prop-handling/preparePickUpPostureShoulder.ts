import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkResolve } from "../../internal/trunk-pose/prepareHumanTrunkResolve";
import { preparePickUpAdjustShoulder } from "./preparePickUpAdjustShoulder";

/**
 * The shoulder joint of an arm in a posture, world metres.
 * Parameter context: The action's context.
 * Parameter side: The arm.
 * Returns: The shoulder at a posture.
 */
export function preparePickUpPostureShoulder(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  return preparePickUpAdjustShoulder(
    side,
    prepareHumanTrunkResolve(context.body, [`${side}UpperArm`]),
  );
}
