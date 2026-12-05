import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * The pushing foot rolled over its ball at an instant.
 */
export interface IHumanMountPushRoll {
  /**
   * The leg's goal: the rolled ankle and foot, bearing on the ball.
   */
  goal: IAutoMovieHumanLimbGoal;

  /**
   * How far the heel has rolled up about the ball, degrees, which the toes
   * extend by.
   */
  roll: number;

  /**
   * The hip's distance from the rolled ankle, metres.
   */
  reach: number;
}
