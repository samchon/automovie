import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStrikingBlade,
} from "@automovie/interface";

import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import {
  preparePrecisionStrokePeak,
} from "../../internal/precision-strokes/preparePrecisionStrokePeak";

/*
 * Plan a one-handed stroke whose path stays in one basin of the arm (a thrust
 * drawn back from its landing, recovered to its guard) with the arm laid as one
 * admitted trajectory (`trajectoryArmGoal`) instead of a fit per sample: the reach from
 * the entry hold to the guard, the path's start, free, as the planner lays it;
 * from there the attack, its follow-through and the recovery to the guard held
 * to the end, instant by instant on the branch and swivel the instant before
 * chose. The trajectory is admitted against the stroke's own speed
 * (`precisionStrokePeak`) and the reach's minimum-jerk peak, 15/8 of its mean
 * speed over the arm's own travel to the guard. A supported stroke is the
 * fitted plan unchanged.
 * Parameter plan: The fitted stroke's planner (`StrikingBlade.plan`).
 * Parameter context: The action's context.
 * Parameter stroke: The stroke.
 * Parameter travel: The arm's own travel from the entry hold to the guard, metres:
 * the greater of the hand's and the elbow's, which the caller measured on the
 * two fitted arms.
 * Returns: The plan, whose decisive instant is `stroke`, its arm traced.
 * When no arm trajectory meets the trajectory's constraints,
 * as the plan is composed.
 */
export function StrikingBladeTraced(
  plan: StrikingBladeTraced.Plan,
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanStrikingBlade.IStroke,
  travel: number,
): IAutoMovieMotionHumanActionPlan {
  if (stroke.support !== null) return plan(context, stroke);
  const goals: IAutoMovieMotionHumanActionPlan = plan(
    context,
    stroke,
    !stroke.stay,
  );
  const { tool, clock }: IAutoMovieMotionHumanStrikingBlade.IStroke = stroke;
  const end: number = clock.end;
  const ready: number = clock.time("strokeStart");
  const reach: number = StrikingBladeTraced.pace(travel, ready);
  const fastest: number = Math.max(
    preparePrecisionStrokePeak(end)(
      goals.posture,
      tool.side === "left" ? "leftArm" : "rightArm",
    ),
    reach,
  );
  return trajectoryArmGoal({
    context,
    side: tool.side,
    plan: goals,
    span: { start: 0, ready, relax: end, end },
    pace: (): number => fastest,
  });
}

/*
 * The planner a traced stroke lays its arm over.
 */
export namespace StrikingBladeTraced {
  /*
   * The peak speed of a minimum-jerk travel: `15 / 8` of the travel over its
   * time (Flash & Hogan 1985), none when there is no time.
   * Parameter travel: The travel, metres.
   * Parameter ready: The seconds it takes.
   * Returns: Metres per second.
   */
  export function pace(travel: number, ready: number): number {
    return ready > 0 ? ((15 / 8) * travel) / ready : 0;
  }

  /*
   * A fitted stroke's planner.
   * Parameter context: The action's context.
   * Parameter stroke: The stroke.
   * Parameter along: Whether the recovery draws the tool back along its path.
   * Returns: The plan.
   */
  export type Plan = (
    context: IAutoMovieMotionHumanActionContext,
    stroke: IAutoMovieMotionHumanStrikingBlade.IStroke,
    along?: boolean,
  ) => IAutoMovieMotionHumanActionPlan;
}
