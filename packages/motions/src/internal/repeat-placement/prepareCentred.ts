import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type { HumanReachTrajectoryRead } from "../reach-placement/HumanReachTrajectoryRead";
import type { BeneathFrame } from "./BeneathFrame";
import { prepareAim } from "./prepareAim";
import { prepareBeneathFrame } from "./prepareBeneathFrame";

/**
 * Prepare a centered sweep's goal, aimed at a target that moves.
 */
export function prepareCentred(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  base: HumanReachTrajectoryRead,
  aim: ReturnType<typeof prepareAim>,
): HumanReachTrajectoryRead {
  const frame: BeneathFrame = prepareBeneathFrame(context, target);
  return (posture, t) => {
    const goal: IAutoMovieHumanLimbGoal = base(posture, t);
    return aim(goal, frame(posture, t).position);
  };
}
