import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A swinging leg's goal at an instant, before its toes turn down.
 */
export interface IHumanMountFlightFlown {
  /**
   * How far through its flight the leg is, 0 to 1.
   *
   * @minimum 0
   * @maximum 1
   */
  ratio: number;

  /**
   * The leg's hip joint, world metres.
   */
  hip: IAutoMovieVector3;

  /**
   * The leg's goal.
   */
  goal: IAutoMovieHumanLimbGoal;
}
