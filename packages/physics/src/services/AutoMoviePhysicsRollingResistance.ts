import type { IAutoMovieStagingResult } from "@automovie/interface";

import { rollingLeverArm } from "../internal/rolling-resistance/rollingLeverArm";
import { rollingTraction } from "../internal/rolling-resistance/rollingTraction";

/** Rolling-resistance contact mechanics for rigid bodies. */
export namespace AutoMoviePhysicsRollingResistance {
  /** A centred rigid body rolling without slip in one direction. */
  export interface ITractionProps {
    /** Mass in kg. */
    readonly mass: number;

    /** Moment of inertia about the rolling axis in kg m². */
    readonly inertia: number;

    /** Perpendicular distance of the axis from the force at the touch in metres. */
    readonly radius: number;

    /** External force along the rolling direction, including weight, in newtons. */
    readonly force: number;

    /** External torque about the centre in newton metres, positive for forward rolling. */
    readonly moment: number;
  }

  /**
   * Tangential reaction needed for rolling on a fixed plane, in newtons.
   * A positive reaction accelerates the centre forward. The caller checks
   * the required reaction against the material and normal load at the touch.
   */
  export function traction(props: ITractionProps): IAutoMovieStagingResult<number> {
    return rollingTraction(props);
  }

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
