import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/**
 * One foot and the goal of its leg.
 */
export interface IStand {
  foot: IAutoMovieResolvedBone;
  goal: IAutoMovieHumanLimbGoal | undefined;
}
