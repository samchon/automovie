import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HUMAN_REACH_SOCKET_FRAME } from "./HUMAN_REACH_SOCKET_FRAME";
import { humanReachSocketTurn } from "./humanReachSocketTurn";

/** Freeze the target, leaving the offset, setback and trace in its original axes. */
export function freezeHumanReachGoal(
  context: IAutoMovieMotionHumanActionContext,
  goal: IAutoMovieMotionHumanEffectorGoal,
  frame: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanEffectorGoal {
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: { ...frame.position },
      rotation: { ...frame.rotation },
    },
  };
  if (humanReachSocketTurn(context, goal))
    Object.defineProperty(target, HUMAN_REACH_SOCKET_FRAME, { value: true });
  return {
    ...goal,
    target,
    align: goal.align ?? (goal.target.type === "site" ? "contact" : "frame"),
    track: "frozen",
  };
}
