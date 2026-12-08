import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import type { IPrepared as IStepOverPrepared } from "../../body-kinematics/step-over/IPrepared";
import { plan as stepOverPlan } from "../../body-kinematics/step-over/plan";
import type { IClock as IStepOverPathClock } from "../../foot-support/step-over-path/IClock";
import type { IObstacle as IHumanObstacleObstacle } from "../../obstacle-clearance/human-obstacle/IObstacle";
import { prepareTracks as prepareStepOverPrepareTracks } from "./prepareTracks";
import { readObstacle as prepareStepOverReadObstacle } from "./readObstacle";

/** Prepare the authored crossing from the existing obstacle and swing laws. */
export function prepare<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  { phases, times, obstacle: subject, lead, onto }: IAutoMovieMotionHumanStep.IOver<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = phases.time(times.leadToeOff);
  const leadLand: number = phases.time(times.leadContact);
  const trailLift: number = phases.time(times.trailToeOff);
  const end: number = phases.time(times.trailContact);
  if (start < 0 || leadLand <= start || trailLift < leadLand ||
    end <= trailLift || phases.end < end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: end,
      reason: "the two positive swing windows must be ordered without overlap inside the phases",
      fix: "place lead toe-off, lead contact, trail toe-off and trail contact in that order",
    });
  if (context.entry.base.kind !== "standing" ||
    !context.entry.feet.left.planted || !context.entry.feet.right.planted)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: context.entry.base.kind,
      reason: "the crossing needs a standing entry with both feet planted",
      fix: "stand before stepping over the obstacle",
    });
  const clock: IStepOverPathClock = {
    duration: phases.end,
    leading: { start, end: leadLand },
    trailing: { start: trailLift, end },
  };
  const obstacle: IHumanObstacleObstacle = prepareStepOverReadObstacle(
    context,
    subject,
  );
  const plan: IStepOverPrepared = stepOverPlan(
    {
      ...context,
      params: {
        obstacle: subject,
        ...(lead === undefined ? {} : { lead }),
        ...(onto === undefined ? {} : { onto }),
      },
    },
    clock,
    obstacle,
  );
  return prepareHumanPart({
    tracks: prepareStepOverPrepareTracks(context, plan, [
      0,
      start,
      (start + leadLand) / 2,
      leadLand,
      trailLift,
      (trailLift + end) / 2,
      end,
      phases.end,
    ]),
    events: plan.events,
    contacts: plan.contacts,
    ends: { kind: "standing" },
  });
}
