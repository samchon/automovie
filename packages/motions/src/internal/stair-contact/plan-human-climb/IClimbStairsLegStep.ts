import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * A leg of the climb at a second: its toes' angles where they extend, degrees,
 * and its goal.
 */
export interface IClimbStairsLegStep {
  toes: [number, number, number] | undefined;
  goal: IAutoMovieHumanLimbGoal;
}
