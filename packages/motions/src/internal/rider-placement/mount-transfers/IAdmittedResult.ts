import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IAdmittedResult {
  goal: IAutoMovieHumanLimbGoal;
  bearing: IAutoMovieVector3;
}
