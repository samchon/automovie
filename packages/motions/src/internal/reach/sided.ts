import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

/**
 * A hand goal moved to the other hand: its surface kept, its side replaced.
 */
export function sided(
  goal: IAutoMovieMotionHumanEffectorGoal,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanEffectorGoal {
  return goal.effector.type === "hand"
    ? { ...goal, effector: { ...goal.effector, side } }
    : goal;
}
