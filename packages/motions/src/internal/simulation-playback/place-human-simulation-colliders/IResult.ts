import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import type { IBox as IPlaceHumanSimulationCollidersBox } from "./IBox";

/**
 * The solids within reach and the box that holds them and the reach.
 */
export interface IResult {
  /**
   * Kinematic bodies, props then obstacles, in the performance's order.
   */
  bodies: IAutoMoviePhysicalSimulationInput.IBody[];

  /**
   * The reach widened to the solids' bounds.
   */
  box: IPlaceHumanSimulationCollidersBox;
}
