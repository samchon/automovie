import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieMotionHumanStrikingHeld,
} from "@automovie/interface";

import { prepareStrikingSupportGoal } from "./prepareStrikingSupportGoal";

/** Apply the support goal only when the staged prop calls for a second hand. */
export function prepareStrikingSupportPosture(
  body: IAutoMovieMotionHumanBody,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
): (
  posture: IAutoMovieMotionHumanPosture,
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  support: IAutoMovieMotionHumanStrikingBlade.ISupport | null,
) => IAutoMovieMotionHumanPosture {
  const left: boolean = tool.side !== "left";
  const goal: ReturnType<typeof prepareStrikingSupportGoal> = prepareStrikingSupportGoal(
    body,
    tool,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    support: IAutoMovieMotionHumanStrikingBlade.ISupport | null,
  ): IAutoMovieMotionHumanPosture => {
    if (support === null) return posture;
    const arm: IAutoMovieHumanLimbGoal = goal(posture, frame, support);
    return {
      ...posture,
      limbs: {
        ...posture.limbs,
        ...(left ? { leftArm: arm } : { rightArm: arm }),
      },
    };
  };
}
