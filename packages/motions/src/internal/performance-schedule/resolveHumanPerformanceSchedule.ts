import { AutoMovieEngineSchedule } from "@automovie/engine";
import type {
  IAutoMovieComposition,
  IAutoMovieError,
  IAutoMovieIntent,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
  IAutoMovieSchedule,
  IAutoMovieScheduleAlignment,
  IAutoMovieScheduleContext,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleEntry,
  IAutoMovieScheduleError,
  IAutoMovieMotionError,
  IAutoMovieScheduleSite,
} from "@automovie/interface";

import {
  findHumanAnchor,
  findHumanPerson,
  readHumanPerformanceWhere,
} from "../action-placement";
import { preparePlaceHumanIntent } from "../action-placement/preparePlaceHumanIntent";
import type { IHumanPlacedPrefix } from "../frame-composition/IHumanPlacedPrefix";
import { cutHolds as humanPerformanceContactsCutHolds } from "../human-contact-windows/human-performance-contacts/cutHolds";
import { instants as humanHitTrackInstants } from "../human-hit-resolution/human-hit-track/instants";
import type { HumanMeetingIndex } from "../human-performance-reading/human-performance-meeting/HumanMeetingIndex";
import { finish as humanPerformanceOverlaysFinish } from "../human-performance-reading/human-performance-overlays/finish";
import { readHumanPerformancePerson } from "../human-performance-reading/readHumanPerformancePerson";
import { recordHumanRefusal } from "../human-refusal-diagnostics/recordHumanRefusal";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { describeUnplayedHumanActionEvent } from "../performance-cues/describeUnplayedHumanActionEvent";
import { findAbandonedHumanActionEvent } from "../performance-cues/findAbandonedHumanActionEvent";
import { recordPlacedHumanActionEvents } from "../performance-cues/recordPlacedHumanActionEvents";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanScheduleActiveSpan } from "./IHumanScheduleActiveSpan";
import { createHumanScheduleRefusal } from "./createHumanScheduleRefusal";
import { prepareHumanScheduleAlignment } from "./prepareHumanScheduleAlignment";
import { readHumanScheduleLatency } from "./readHumanScheduleLatency";
import { readHumanScheduleProximity } from "./readHumanScheduleProximity";
import { cuedLayers } from "./resolve-human-performance-schedule/cuedLayers";
import { prepareAdditionalDisplay } from "./resolve-human-performance-schedule/prepareAdditionalDisplay";
import { isHumanMotionAbort, type IHumanMotionAbortFinding } from "../human-refusal-diagnostics/humanMotionAbort";
import type { IHumanMotionAbortPlace } from "../human-refusal-diagnostics/IHumanMotionAbortPlace";

/**
 * Place a performance on the film clock with scoped timing demand. Report
 * scheduler refusals with occurrence context and preserve callback errors.
 * Parameter self: The performance's state.
 * Parameter input: The performance's input.
 * Parameter meetings: The state's meeting records and their index.
 * Returns: The resolved schedule.
 */
export function resolveHumanPerformanceSchedule(
  self: IHumanPerformanceState,
  input: IAutoMovieMotionHumanPerformance.IInput,
  meetings: HumanMeetingIndex,
  composition: IAutoMovieComposition = input.composition,
): IAutoMovieSchedule {
  const certifiedStops: Map<IAutoMovieIntent, IAutoMovieMotionHumanSegment> =
    new Map();
  // Each performer's composed prefix, as this resolution's last append left it.
  const prefixes: Map<IAutoMovieMotionHumanSegment.IPerson, IHumanPlacedPrefix> =
    new Map();
  const additionalDisplay: (subject: string) => boolean =
    prepareAdditionalDisplay(composition, input.layers);
  const result = AutoMovieEngineSchedule.resolveResult(composition, {
    skipUnplaced(
      error: IAutoMovieScheduleError,
      site: IAutoMovieScheduleSite,
    ): boolean {
      if (error.subject !== undefined)
        readHumanPerformancePerson(self, error.subject);
      const finding: IAutoMovieMotionError | undefined = diagnose(error, site.ordinal);
      if (finding === undefined || self.diagnostics === undefined) return false;
      addFinding(finding, site.start);
      return true;
    },
    timing: (
      intent: IAutoMovieIntent,
      context: IAutoMovieScheduleContext,
    ): ReturnType<ReturnType<typeof preparePlaceHumanIntent>> => {
      // A read of a person whose actions a later part of an open group
      // holds places that part first, through the resolver's demand;
      // the previous timing's demand comes back after a nested one.
      const outer: IHumanPerformanceState["demand"] =
        self.demand;
      const outerHorizon: IHumanPerformanceState["horizon"] =
        self.horizon;
      const outerAnchored: IHumanPerformanceState["demandAnchor"] =
        self.demandAnchor;
      const outerMeeting: IHumanPerformanceState["meeting"] =
        self.meeting;
      self.demand = context.demand;
      self.horizon = context.horizon;
      self.demandAnchor = context.demandAnchor;
      self.meeting = context.meeting;
      try {
        return preparePlaceHumanIntent(
          self,
          intent,
          context.entries,
          false,
          meetings,
          prefixes,
          context.checkCut,
        )(context.start);
      } finally {
        self.demand = outer;
        self.horizon = outerHorizon;
        self.demandAnchor = outerAnchored;
        self.meeting = outerMeeting;
      }
    },
    until: (
      intent: IAutoMovieIntent,
      placed: IHumanScheduleActiveSpan,
    ): number | undefined => {
      if (self.placement?.recorded !== undefined)
        self.placement.unrecordedSubjects?.add(intent.subject);
      try {
        return readHumanScheduleProximity(
          self,
          intent,
          placed,
          additionalDisplay,
          certifiedStops,
        );
      } catch (error) {
        if (!(isHumanMotionAbort(error))) throw error;
        recordHumanRefusal(self,
          error.locate(readHumanPerformanceWhere(self, intent)),
        );
        return undefined;
      }
    },
    state: (entry: IAutoMovieScheduleEntry): void => {
      try {
        const stopped: IAutoMovieMotionHumanSegment | undefined =
          certifiedStops.get(entry.intent);
        if (stopped !== undefined) {
          certifiedStops.delete(entry.intent);
          // Later candidates read the cut display, including the hold after
          // its closing second, while the rest of the schedule is placed.
          stopped.end = entry.end;
        }
        const overlay: boolean = self.riding[entry.index] === true;
        const recordsLayerEvents: boolean =
          !overlay && (input.layers?.[entry.subject]?.length ?? 0) > 0;
        if (!overlay && !recordsLayerEvents && entry.cut === undefined) return;
        const person: IAutoMovieMotionHumanSegment.IPerson =
          readHumanPerformancePerson(self, entry.subject);
        if (recordsLayerEvents)
          recordPlacedHumanActionEvents(self, person, entry);
        if (!overlay && entry.cut === undefined) return;
        if (overlay) {
          const where = readHumanPerformanceWhere(self, entry.intent);
          for (const finding of humanPerformanceOverlaysFinish(self, person, entry))
            addFinding({
              ...finding,
              performer: finding.performer || where.performer,
              act: finding.act || where.act,
              instance: finding.instance || where.instance,
            }, finding.location?.filmTime ?? entry.end);
        }
        if (entry.cut !== undefined)
          humanPerformanceContactsCutHolds(person, entry.index, entry.end).apply();
      } catch (error) {
        if (!(isHumanMotionAbort(error))) throw error;
        recordHumanRefusal(
          self, error.locate(readHumanPerformanceWhere(self, entry.intent)),
          entry.end,
        );
      }
    },
    realizedEnd: (entry: IAutoMovieScheduleEntry): number | undefined =>
      self.clipped[entry.index],
    // A struck subject's hits are a track computed from what is placed.
    instants: (of: string): readonly IAutoMovieScheduleCue[] | undefined =>
      humanHitTrackInstants(self, of),
    cues: {
      ...self.cues,
      ...cuedLayers(self),
    },
    align: (
      intent: IAutoMovieIntent,
      instant: string,
      target: number,
      context: IAutoMovieScheduleAlignment,
    ): number | undefined => {
      const where: IHumanMotionAbortPlace =
        readHumanPerformanceWhere(self, intent);
      try {
        const aligned = prepareHumanScheduleAlignment(
          self,
          intent,
          instant,
          context,
          meetings,
          prefixes,
        )(target + readHumanScheduleLatency(self, intent, context, where));
        if (!aligned.success) {
          for (const finding of aligned.errors) collect(finding, target);
          return undefined;
        }
        return aligned.value;
      } catch (error) {
        if (!(isHumanMotionAbort(error))) throw error;
        if (findHumanPerson(self, intent.subject) === undefined) throw error;
        recordHumanRefusal(self, error.locate(where), target);
        return undefined;
      }
    },
  });
  if (result.success) return result.value;
  for (const finding of result.errors) collect(finding);
  return result.value ?? buildFallbackSchedule(self);

  function collect(
    finding: IAutoMovieMotionError | IAutoMovieError.Mapper["schedule"],
    observed?: number,
  ): void {
    if (finding.domain === "motion") {
      addFinding(finding, finding.location?.filmTime ?? observed ?? 0);
      return;
    }
    const filmTime: number = observed ?? finding.site.start;
    if (finding.kind === "callback") {
      const stopped: unknown = finding.value;
      if (isHumanMotionAbort(stopped)) {
        const errors: readonly IHumanMotionAbortFinding[] = stopped.findings ?? [{ refusal: stopped }];
        for (const error of errors)
          addFinding(toHumanMotionError(error.refusal, error.time ?? filmTime, error.point), filmTime);
        return;
      }
      addFinding(toHumanMotionError({
        kind: "rule",
        axis: finding.path,
        value: stopped,
        reason: finding.reason,
        fix: finding.fix,
      }, filmTime), filmTime);
      return;
    }
    addFinding(diagnose(finding, finding.site.ordinal) ?? toHumanMotionError({
      kind: "parameter",
      performer: finding.subject,
      act: finding.capability,
      axis: finding.path,
      value: finding.value,
      reason: finding.reason,
      fix: finding.fix,
    }, filmTime), filmTime);
  }

  function addFinding(finding: IAutoMovieMotionError, filmTime: number): void {
    const diagnostics = self.diagnostics;
    if (diagnostics === undefined || diagnostics.includes(finding)) return;
    if (finding.location?.filmTime !== undefined) diagnostics.push(finding);
    else diagnostics.push({ ...finding, location: { ...finding.location, filmTime } });
  }

  function diagnose(
    error: IAutoMovieScheduleError,
    ordinal: number | undefined,
  ): IAutoMovieMotionError | undefined {
    return createHumanScheduleRefusal(
      error,
      (subject: string, capability: string): number =>
        readHumanPerformanceWhere(self, { subject, capability }).instance,
      (of: string, event: string): string | undefined => {
        const placed: IAutoMovieMotionHumanPerformanceState.IPlacedSubject | undefined =
          findHumanAnchor(self, of);
        if (placed === undefined) return undefined;
        const lost: IAutoMovieScheduleCue | undefined =
          findAbandonedHumanActionEvent(placed, placed.end, event, ordinal ?? 0);
        return lost === undefined
          ? undefined
          : describeUnplayedHumanActionEvent(of, lost, placed.end);
      },
    );
  }
}

/** Build a valid schedule from already-placed segments if the scheduler refused a node. */
function buildFallbackSchedule(
  self: IHumanPerformanceState,
): IAutoMovieSchedule {
  const entries: IAutoMovieScheduleEntry[] = [];
  let end: number = 0;
  for (const person of self.people) {
    for (const segment of [...person.segments, ...person.overlays]) {
      const segmentEnd: number = Number.isFinite(segment.end)
        ? segment.end
        : segment.entryTime + segment.motion.end;
      if (segmentEnd > end) end = segmentEnd;
      entries.push({
        index: segment.entry,
        subject: person.performer.subject,
        intent: {
          subject: person.performer.subject,
          capability: segment.name,
          ...(segment.id !== segment.name ? { anchor: segment.id } : {}),
        },
        start: segment.entryTime,
        end: segmentEnd,
        events: segment.motion.events.map((event) => ({
          name: event.name,
          time: segment.offset + event.time,
        })),
      });
    }
  }
  entries.sort(
    (a: IAutoMovieScheduleEntry, b: IAutoMovieScheduleEntry): number =>
      a.index - b.index,
  );
  return { entries, end };
}
