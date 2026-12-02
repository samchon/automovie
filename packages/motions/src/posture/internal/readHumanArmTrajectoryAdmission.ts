import { HumanArmTrajectoryKnots } from "./HumanArmTrajectoryKnots";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { prepareHumanArmTrajectoryEvaluate } from "./HumanArmTrajectoryEvaluate";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";

/*
 * The reading of an arms' trajectory as it is played back: the knots'
 * interpolant (`HumanArmTrajectoryKnots.read`, the one playback reads) at
 * every instant of the frame grid and read by the trajectory model's own
 * evaluation (`HumanArmTrajectoryEvaluate`) as the optimiser reads its
 * iterates: every motion term at every grid instant, with every site,
 * allowance and base of that instant, and the clearance at and between frame
 * instants. It validates an earlier plan's solution before reusing it.
 * Parameter c: The knots' context.
 * Parameter fine: The context at the frame grid's instants over the same
 * span, its first and last the knots'.
 * Returns: The reader of the reading from each arm's coordinates at each knot
 * and the same bounded knot rates used in playback.
 */
export function prepareReadHumanArmTrajectoryAdmission(
  c: HumanArmTrajectoryModel.IContext,
  fine: HumanArmTrajectoryModel.IContext,
): (
  x: readonly (readonly (readonly number[])[])[],
  rates: HumanArmTrajectoryKnots.IRates,
) => IHumanArmTrajectoryReading {
  const read = HumanArmTrajectoryKnots.prepareRead(c.times, fine.times);
  const evaluate = prepareHumanArmTrajectoryEvaluate(fine);
  return (
    x: readonly (readonly (readonly number[])[])[],
    rates: HumanArmTrajectoryKnots.IRates,
  ): IHumanArmTrajectoryReading => {
    const at: number[][][] = read(x, rates);
    return {
      x: at,
      evaluation: evaluate(at),
    };
  };
}
