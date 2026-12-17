import type { IAdmittedHumanArmTrajectory } from "../../arm-trajectory/solver/IAdmittedHumanArmTrajectory";
import type { IHumanArmTrajectoryReading } from "../../arm-trajectory/solver/IHumanArmTrajectoryReading";
import { repairHumanArmTrajectory } from "../../arm-trajectory/solver/repairHumanArmTrajectory";
import { prepareBoundedHumanArmKnotRates } from "../../arm-trajectory/timing/prepareBoundedHumanArmKnotRates";
import { prepareHumanArmContinuousDuration } from "../../arm-trajectory/timing/prepareHumanArmContinuousDuration";
import { prepareHumanArmTrajectoryPlayback } from "../../arm-trajectory/timing/prepareHumanArmTrajectoryPlayback";
import { prepareHumanArmTrajectoryTransports } from "../../arm-trajectory/timing/prepareHumanArmTrajectoryTransports";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";

/**
 * Redistribute an arm's approach and return on the existing tool clock.
 *
 * The work sites keep their original times. Use the arm planner's TOPP-RA
 * transport before local repair, then certify the same interpolant that
 * the continuous working-face check and playback will read.
 */
export function retimeToolTransport(
  laid: IAdmittedHumanArmTrajectory,
  shaft: boolean = false,
  exceeded?: ReadonlySet<number>,
): IAdmittedHumanArmTrajectory {
  const { context, evaluation, x, evaluate } = laid.read;
  if (evaluation === undefined) return laid;
  if (evaluation.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE &&
      (evaluation.worst.term === "speed" || exceeded !== undefined)) {
    const moved: ReturnType<ReturnType<typeof prepareHumanArmTrajectoryTransports>> =
      prepareHumanArmTrajectoryTransports(context, exceeded)({ x, evaluation });
    if (moved.success && moved.ratio <= 1 && moved.x !== x) {
      const candidate: IAdmittedHumanArmTrajectory | undefined = admit({
        x: moved.x,
        evaluation: evaluate(moved.x),
      });
      if (candidate !== undefined) return candidate;
    }
    // A discretely feasible trajectory has no placement residual for the
    // spatial repair to solve. Preserve the continuous timing diagnostic.
    if (exceeded !== undefined) return laid;
  } else if (!shaft) return laid;
  // The seed came from a single point projection. Solve the two shaft
  // points together on this grid before rejecting a missed socket.
  const repaired: IHumanArmTrajectoryReading | undefined =
    repairHumanArmTrajectory(context, laid, true).reading;
  return repaired === undefined ? laid : (admit(repaired) ?? laid);

  function admit(
    path: IHumanArmTrajectoryReading,
  ): IAdmittedHumanArmTrajectory | undefined {
    if (!(path.evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE))
      return undefined;
    const rates: ReturnType<ReturnType<typeof prepareBoundedHumanArmKnotRates>> =
      prepareBoundedHumanArmKnotRates(context)(path.x);
    const span: number = context.times.at(-1)! - context.times[0]!;
    if (
      !(prepareHumanArmContinuousDuration(context, () => rates)(path.x) <=
      span)
    )
      return undefined;
    return {
      admitted: true,
      refused: "",
      trajectories: path.x.map((_, index: number) =>
        prepareHumanArmTrajectoryPlayback(
          context.setups,
          context.times,
          path.x,
          index,
          rates,
        ),
      ),
      read: {
        context,
        evaluate,
        problem: laid.read.problem,
        of: laid.read.of,
        ...(laid.read.mirrored ? { mirrored: true } : {}),
        ...path,
        rates,
      },
    };
  }
}
