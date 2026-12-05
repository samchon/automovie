import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { TrajectoryArmGoalLimb } from "../arm-targeting/TrajectoryArmGoalLimb";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { trajectoryArmGoal } from "../arm-placement/trajectoryArmGoal";
import { preparePrecisionStrokePeak } from "./preparePrecisionStrokePeak";
import { TRAJECTORY_PRECISION_STROKE_GRASP } from "./trajectoryPrecisionStroke";

/**
 * Lay a precision stroke's arms as one trajectory on the stroke's own goals.
 *
 * The trajectory (`trajectoryArmGoal`) replaces a fit per instant. The
 * striking arm reaches through its backswing to the contact, holds the goal
 * at the contact instant and returns by `end`, admitted against the hand
 * goal's peak speed along its path (`precisionStrokePeak`). A `second` hand
 * on the implement (a putter, a club, a stick, a bat) joins the same
 * trajectory, the two hands' closing segments the grasp's contact.
 *
 * @param plan The stroke's plan, whose posture writes the arms' goals.
 * @param body The body.
 * @param side The striking arm.
 * @param entry The pose the stroke starts from, whose arm angles the reach
 *   leaves.
 * @param clock The stroke's clock.
 * @param hand The striking hand's grip point at the entry, world metres,
 *   where the reach to the backswing starts and the return ends.
 * @param second The other hand on the implement; none for a one-handed
 *   stroke.
 * @returns The plan with its arms written by the trajectory.
 * @throws When no arm trajectory meets the trajectory's constraints, as the
 *   plan is composed.
 */
export function prepareTrajectoryPrecisionStroke(
  plan: IAutoMovieMotionHumanActionPlan,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  entry: IAutoMoviePose,
  clock: IAutoMovieMotionClock,
  hand: IAutoMovieVector3,
  second?: AutoMovieHumanSide,
): IAutoMovieMotionHumanActionPlan {
  // The tool's attitude is the one hard constraint, at the contact: the
  // trajectory holds the stroke's goal on the contact instant alone, the pose the
  // address found clear (`PrecisionStrokeForms.address`); the swing before
  // is the arm's reach, and after it the arm returns freely to its rest, each
  // finding its own clear attitude.
  const ready: number = clock.time("stroke");
  const relax: number = ready;
  const limb: TrajectoryArmGoalLimb = side === "left" ? "leftArm" : "rightArm";
  const fastest: number = Math.max(
    preparePrecisionStrokePeak(clock.end)(plan.posture, limb),
    // The reach from the entry to the backswing, a minimum-jerk movement
    // over the stroke's preparation: its peak is 15/8 of its mean speed.
    ready > 0
      ? (15 / 8) *
          (AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              plan.posture(ready).limbs[limb]?.point ?? hand,
              hand,
            ),
          ) /
            ready)
      : 0,
    // The return from the stroke's end to the entry's place, over the
    // stroke's recovery, the same minimum-jerk peak.
    (15 / 8) *
      (AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          plan.posture(relax).limbs[limb]?.point ?? hand,
          hand,
        ),
      ) /
        (clock.end - relax)),
  );
  return trajectoryArmGoal({
    context: { body, entry: { pose: entry } },
    side,
    plan,
    span: {
      start: 0,
      ready,
      relax,
      end: clock.end,
    },
    pace: (): number => fastest,
    ...(second === undefined
      ? {}
      : {
          grasp: TRAJECTORY_PRECISION_STROKE_GRASP,
          with: [
            {
              side: second,
              rest: prepareHumanArmAnglesAngles(second)(entry),
              grasp: TRAJECTORY_PRECISION_STROKE_GRASP,
            },
          ],
        }),
  });
}
