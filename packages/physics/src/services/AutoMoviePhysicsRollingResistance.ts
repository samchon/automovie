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
   */
  export function leverArm(props: ILeverArmProps): number {
    return rollingLeverArm(props);
  }
}
