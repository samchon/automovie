import type {
  IAutoMovieError,
  IAutoMovieIntent,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResult,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import type { HumanPlacementClock } from "../../action-placement/HumanPlacementClock";
import { preparePlaceHumanIntent } from "../../action-placement/preparePlaceHumanIntent";
import type { IHumanPlacedPrefix } from "../../frame-composition/IHumanPlacedPrefix";
import type { HumanMeetingIndex } from "../../human-performance-reading/human-performance-meeting/HumanMeetingIndex";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IAlignedArmSlot } from "../IAlignedArmSlot";

/** Measure a trial's lead and roll back the mutual timings it recorded. */
export function prepareLead(
  self: IHumanPerformanceState,
  intent: IAutoMovieIntent,
  instant: string,
  entries: readonly IAutoMovieScheduleEntry[],
  meetings: HumanMeetingIndex,
  prefixes: Map<IAutoMovieMotionHumanSegment.IPerson, IHumanPlacedPrefix>,
  arms?: IAlignedArmSlot,
): (
  start: number,
  clock?: HumanPlacementClock,
) => IAutoMovieResult<number, IAutoMovieMotionError | IAutoMovieError.Mapper["schedule"], number | null> {
  const place = preparePlaceHumanIntent(
    self,
    intent,
    entries,
    true,
    meetings,
    prefixes,
    undefined,
    undefined,
    undefined,
    arms,
  );
  return (start: number, clock?: HumanPlacementClock) => {
    const recorded: number = meetings.records.length;
    const timings: number = self.timings.length;
    let trial: ReturnType<typeof place>;
    try {
      trial = place(start, clock);
    } finally {
      meetings.truncate(recorded);
      self.timings.length = timings;
    }
    if (!trial.success) {
      const hint: number | undefined = trial.value === null
        ? undefined
        : (trial.value.events ?? []).find(
            (e: IAutoMovieMotionEvent): boolean => e.name === instant,
          )?.time;
      return { ...trial, value: hint ?? null };
    }
    const timing = trial.value;
    const second: number | undefined =
      (timing.events ?? []).find(
        (e: IAutoMovieMotionEvent): boolean => e.name === instant,
      )?.time ??
      (instant === "start" ? 0 : instant === "end" ? timing.duration : undefined);
    if (second === undefined)
      return { success: false, value: null, errors: [toHumanMotionError({
          kind: "parameter",
          axis: "sync",
          value: instant,
          feasible: {
            kind: "alternatives",
            values: [
              "start",
              ...(timing.events ?? []).map(
                (e: IAutoMovieMotionEvent): string => e.name,
              ),
              "end",
            ],
          },
          reason: `${intent.capability} has no instant named ${instant}`,
          fix: "align one of the instants the action has",
      }, start)] };
    return { success: true, value: second };
  };
}
