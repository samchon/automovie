import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { plan as stepOverPlan } from "../../body-kinematics/step-over/plan";
import type { IClock as IStepOverPathClock } from "../../foot-support/step-over-path/IClock";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareTracks as prepareStepOverPrepareTracks } from "./prepareTracks";
import { readObstacle as prepareStepOverReadObstacle } from "./readObstacle";

/** Prepare the authored crossing from the existing obstacle and swing laws. */
export function prepare<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  { phases, times, obstacle: subject, lead, onto }: IAutoMovieMotionHumanStep.IOver<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const clockRead = readHumanValidation(context, () => ({
    start: phases.time(times.leadToeOff),
    leadLand: phases.time(times.leadContact),
    trailLift: phases.time(times.trailToeOff),
    end: phases.time(times.trailContact),
  }));
  if (!clockRead.success) return clockRead;
  const { start, leadLand, trailLift, end } = clockRead.value;
  if (start < 0 || leadLand <= start || trailLift < leadLand ||
    end <= trailLift || phases.end < end)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "times",
      value: end,
      reason: "the two positive swing windows must be ordered without overlap inside the phases",
      fix: "place lead toe-off, lead contact, trail toe-off and trail contact in that order",
    });
  if (context.entry.base.kind !== "standing" ||
    !context.entry.feet.left.planted || !context.entry.feet.right.planted)
    return refuseHumanMotion({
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
  const obstacle: ReturnType<typeof prepareStepOverReadObstacle> = prepareStepOverReadObstacle(context, subject);
  if (!obstacle.success) return obstacle;
  const walked: IAutoMovieResult<ReturnType<typeof stepOverPlan>, IAutoMovieMotionError, null> = readHumanValidation(context, () => stepOverPlan(
    {
      ...context,
      params: {
        obstacle: subject,
        ...(lead === undefined ? {} : { lead }),
        ...(onto === undefined ? {} : { onto }),
      },
    },
    clock,
    obstacle.value,
  ), start);
  if (!walked.success) return walked;
  const planned: ReturnType<typeof stepOverPlan> = walked.value;
  if (!planned.success) return planned;
  const plan = planned.value;
  const fitted = prepareStepOverPrepareTracks(context, plan, [
      0,
      start,
      (start + leadLand) / 2,
      leadLand,
      trailLift,
      (trailLift + end) / 2,
      end,
      phases.end,
  ]);
  if (!fitted.success && fitted.value === null) return { ...fitted, value: null };
  const tracks = fitted.value!;
  const available = fitted.success ? 1 : tracks.end / phases.end;
  const value = prepareHumanPart({
    tracks: tracks.tracks,
    events: fitted.success ? plan.events : plan.events.filter(({ time }) => time <= tracks.end),
    contacts: fitted.success ? plan.contacts : plan.contacts.flatMap((contact) =>
      contact.start > available ? [] : [{ ...contact, end: Math.min(available, contact.end) }]),
    ...(fitted.success ? { ends: { kind: "standing" } } : {}),
  });
  const warnings: IAutoMovieMotionError[] = [...(obstacle.warnings ?? []), ...(planned.warnings ?? []), ...(fitted.warnings ?? [])];
  return { ...fitted, value, ...(warnings.length === 0 ? {} : { warnings }) };
}
