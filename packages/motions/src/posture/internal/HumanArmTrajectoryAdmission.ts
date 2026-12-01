import { HumanArmTrajectoryKnots } from "./HumanArmTrajectoryKnots";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryEvaluate } from "./HumanArmTrajectoryEvaluate";

/*
 * The reading of an arms' trajectory as it is played back: the knots'
 * interpolant (`HumanArmTrajectoryKnots.read`, the one playback reads) at every
 * instant of the frame grid and read by the trajectory model's own evaluation
 * (`HumanArmTrajectoryModel.evaluate`) as the optimiser reads its iterates:
 * every motion term at every grid instant, with every site, allowance and base
 * of that instant, and the clearance at and between frame instants.
 *
 * This entry validates an earlier plan's solution before reusing it.
 */
export namespace HumanArmTrajectoryAdmission {
  /*
   * A trajectory read on the frame grid.
   */
  export interface IReading {
    /*
     * Each arm's coordinates at each grid instant, the interpolant's.
     */
    x: number[][][];

    /*
     * The model's evaluation of them on the grid's context.
     */
    evaluation: HumanArmTrajectoryModel.IEvaluation;
  }

  /*
   * Read a trajectory on the frame grid.
   * Parameter c: The knots' context.
   * Parameter fine: The context at the frame grid's instants over the same span,
   * its first and last the knots'.
   * Parameter x: Each arm's coordinates at each knot.
   * Parameter rates: The same bounded knot rates used in playback.
   * Returns: The reading.
   */
  export function read(
    c: HumanArmTrajectoryModel.IContext,
    fine: HumanArmTrajectoryModel.IContext,
    x: readonly (readonly (readonly number[])[])[],
    rates: HumanArmTrajectoryKnots.IRates,
  ): IReading {
    const at: number[][][] = HumanArmTrajectoryKnots.read(
      c.times,
      fine.times,
      x,
      rates,
    );
    return {
      x: at,
      evaluation: HumanArmTrajectoryEvaluate(fine, at),
    };
  }
}
