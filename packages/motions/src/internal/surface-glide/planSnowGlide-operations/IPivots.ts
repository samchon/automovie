import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * One edge's pivot of each ski, prepared for the goal and the cant it turns by.
 */
export interface IPivots {
  left: (
    goal: IAutoMovieHumanLimbGoal,
    degrees: number,
  ) => IAutoMovieHumanLimbGoal;
  right: (
    goal: IAutoMovieHumanLimbGoal,
    degrees: number,
  ) => IAutoMovieHumanLimbGoal;
}
