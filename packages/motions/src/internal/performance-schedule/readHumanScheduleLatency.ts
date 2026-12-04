import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanResponse,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleAlignment,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import { HumanResponse } from "../../skill/internal/HumanResponse";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import {
  readHumanPerformancePerson,
} from "../human-performance-reading/readHumanPerformancePerson";

/**
 * Draw latency on the action occurrence's seeded stream. A same-occurrence
 * preparatory cue warns the performer, and unspecified latency is zero.
 */
export function readHumanScheduleLatency(
  self: IAutoMovieMotionHumanPerformanceState,
  intent: IAutoMovieIntent,
  context: IAutoMovieScheduleAlignment,
  where: IAutoMovieMotionHumanRefusal.IWhere,
): number {
  const raw: unknown = intent.parameters?.latency;
  const kind: IAutoMovieMotionHumanResponse.Latency | undefined =
    raw === "reaction"
      ? "reaction"
      : typeof raw === "object" &&
          raw !== null &&
          "mean" in raw &&
          "spread" in raw
        ? { mean: Number(raw.mean), spread: Number(raw.spread) }
        : undefined;
  if (kind === undefined) return 0;
  const person: IAutoMovieMotionHumanSegment.IPerson =
    readHumanPerformancePerson(self, intent.subject);
  const event: string | undefined = context.anchor.event;
  const index: number = context.anchor.index ?? 0;
  const warned: boolean =
    event !== undefined &&
    context.anchor.instants.filter(
      (cue: IAutoMovieScheduleCue): boolean => cue.name === `${event}Caution`,
    ).length > index;
  return HumanResponse.latency(
    person.skill,
    HumanSkill.stream(
      person.skill,
      intent.subject,
      intent.anchor ?? intent.capability,
      where.instance,
      "latency",
    ),
    kind,
    warned,
    person.performer.attributes,
  );
}
