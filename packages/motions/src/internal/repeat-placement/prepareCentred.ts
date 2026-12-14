import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { HumanReachTrajectoryRead } from "../reach-placement/HumanReachTrajectoryRead";
import type { BeneathFrame } from "./BeneathFrame";
import { observeStrokeGoal } from "./observeStrokeGoal";
import { prepareAim } from "./prepareAim";
import { prepareBeneathFrame } from "./prepareBeneathFrame";
import { prepareStrokeGoal } from "./prepareStrokeGoal";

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
  return prepareStrokeGoal(
    (posture: IAutoMovieMotionHumanPosture, t: number): ReturnType<typeof observeStrokeGoal> => {
      const goal: ReturnType<typeof observeStrokeGoal> = observeStrokeGoal(
        base,
        posture,
        t,
      );
      if (!goal.success) return goal;
      const placed: ReturnType<BeneathFrame> = frame(posture, t);
      if (!placed.success) return withContactWarnings(placed, goal);
      return withContactWarnings(
        { ...placed, value: aim(goal.value, placed.value.position) },
        goal,
      );
    },
  );
}
