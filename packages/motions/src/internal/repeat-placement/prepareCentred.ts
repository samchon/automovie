import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { HumanReachTrajectoryRead } from "../reach-placement/HumanReachTrajectoryRead";
import type { BeneathFrame } from "./BeneathFrame";
import { observeStrokeGoal } from "./observeStrokeGoal";
import { prepareBeneathFrame } from "./prepareBeneathFrame";
import { prepareStrokeGoal } from "./prepareStrokeGoal";

/**
 * Prepare a centered sweep's goal, aimed at a target that moves.
 */
export function prepareCentred(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  base: HumanReachTrajectoryRead,
  aim: (
    goal: IAutoMovieHumanLimbGoal,
    point: IAutoMovieVector3,
    t: number,
  ) => ReturnType<typeof observeStrokeGoal>,
): HumanReachTrajectoryRead {
  const frame: BeneathFrame = prepareBeneathFrame(context, target);
  return prepareStrokeGoal(
    (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): ReturnType<typeof observeStrokeGoal> => {
      const goal: ReturnType<typeof observeStrokeGoal> = observeStrokeGoal(
        base,
        posture,
        t,
      );
      if (!goal.success) return goal;
      const placed: ReturnType<BeneathFrame> = frame(posture, t);
      if (!placed.success) return withContactWarnings(placed, goal);
      return withContactWarnings(
        aim(goal.value, placed.value.position, t),
        goal,
        placed,
      );
    },
  );
}
