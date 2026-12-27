import type { IAutoMovieStagingResult } from "@automovie/interface";

import { rollingLeverArm } from "../internal/rolling-resistance/rollingLeverArm";

/** Rolling-resistance contact mechanics for rigid bodies. */
export namespace AutoMoviePhysicsRollingResistance {
  /** Inputs for computing the rolling-resistance lever arm `coefficient * radius`. */
  export interface ILeverArmProps {
    /**
     * Dimensionless rolling resistance coefficient (retarding force over normal
     * load).
     *
     * @minimum 0
     */
    readonly coefficient: number;

    /**
     * Radius of the rolling body, m.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;
  }

  /**
   * Compute the forward normal-reaction lever arm `coefficient * radius` (m)
   * that generates the rolling-resistance moment `M_rr = leverArm * N`.
   * Zero resistance is valid. Invalid measurements have no lever arm.
   */
  export function leverArm(
    props: ILeverArmProps,
  ): IAutoMovieStagingResult<number> {
    return rollingLeverArm(props);
  }
}
