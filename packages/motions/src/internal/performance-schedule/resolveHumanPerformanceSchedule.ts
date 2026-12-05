import { AutoMovieEngineSchedule } from "@automovie/engine";
import type {
  IAutoMovieComposition,
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanSegment,
  IAutoMovieSchedule,
  IAutoMovieScheduleAlignment,
  IAutoMovieScheduleContext,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { recordPlacedHumanActionEvents } from "../performance-cues/recordPlacedHumanActionEvents";
import { findAbandonedHumanActionEvent } from "../performance-cues/findAbandonedHumanActionEvent";
import {
  describeUnplayedHumanActionEvent,
} from "../performance-cues/describeUnplayedHumanActionEvent";
import {
  readHumanPerformancePerson,
} from "../human-performance-reading/readHumanPerformancePerson";
import { findHumanAnchor, readHumanPerformanceWhere } from "../action-placement";
import { createHumanScheduleRefusal } from "./createHumanScheduleRefusal";
import { findHumanLayer } from "../performance-layers/findHumanLayer";
import { preparePlaceHumanIntent } from "../action-placement/preparePlaceHumanIntent";
import { readHumanLayerAnchors } from "../performance-layers/readHumanLayerAnchors";
import type { IHumanScheduleActiveSpan } from "./IHumanScheduleActiveSpan";
import type { IHumanPlacedPrefix } from "../frame-composition/IHumanPlacedPrefix";
import type { HumanMeetingIndex } from "../human-performance-reading/human-performance-meeting/HumanMeetingIndex";
import { prepareHumanScheduleAlignment } from "./prepareHumanScheduleAlignment";
import { readHumanScheduleLatency } from "./readHumanScheduleLatency";
import { readHumanScheduleProximity } from "./readHumanScheduleProximity";
import { finish as humanPerformanceOverlaysFinish } from "../human-performance-reading/human-performance-overlays/finish";
import { cutHolds as humanPerformanceContactsCutHolds } from "../human-contact-windows/human-performance-contacts/cutHolds";
import { instants as humanHitTrackInstants } from "../human-hit-resolution/human-hit-track/instants";

/**
 * Place a performance on the film clock with scoped timing demand. Report
 * scheduler refusals with occurrence context and preserve callback errors.
 * Parameter self: The performance's state.
 * Parameter input: The performance's input.
 * Parameter meetings: The state's meeting records and their index.
 * Returns: The resolved schedule.
 */
export function resolveHumanPerformanceSchedule(
  self: IAutoMovieMotionHumanPerformanceState,
  input: IAutoMovieMotionHumanPerformance.IInput,
  meetings: HumanMeetingIndex,
): IAutoMovieSchedule {
  const certifiedStops: Map<IAutoMovieIntent, IAutoMovieMotionHumanSegment> =
    new Map();
  // Each performer's composed prefix, as this resolution's last append left it.
  const prefixes: Map<IAutoMovieMotionHumanSegment.IPerson, IHumanPlacedPrefix> =
    new Map();
  const additionalDisplay: (subject: string) => boolean =
    prepareAdditionalDisplay(input);
  const result = AutoMovieEngineSchedule.resolveResult(input.composition, {
    timing: (
      intent: IAutoMovieIntent,
      context: IAutoMovieScheduleContext,
    ): IAutoMovieIntentTiming => {
      const where: IAutoMovieMotionHumanRefusal.IWhere =
        readHumanPerformanceWhere(self, intent);
      // A read of a person whose actions a later part of an open group
      // holds places that part first, through the resolver's demand;
      // the previous timing's demand comes back after a nested one.
      const outer: IAutoMovieMotionHumanPerformanceState["demand"] =
        self.demand;
      const outerHorizon: IAutoMovieMotionHumanPerformanceState["horizon"] =
        self.horizon;
      const outerAnchored: IAutoMovieMotionHumanPerformanceState["demandAnchor"] =
        self.demandAnchor;
      const outerMeeting: IAutoMovieMotionHumanPerformanceState["meeting"] =
        self.meeting;
      self.demand = context.demand;
      self.horizon = context.horizon;
      self.demandAnchor = context.demandAnchor;
      self.meeting = context.meeting;
      try {
        return AutoMovieMotionHumanRefusal.located(
          where,
          (): IAutoMovieIntentTiming =>
            preparePlaceHumanIntent(
              self,
              intent,
              context.entries,
              false,
              meetings,
              prefixes,
            )(context.start),
        );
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
    ): number | undefined =>
      readHumanScheduleProximity(
        self,
        intent,
        placed,
        additionalDisplay,
        certifiedStops,
      ),
    state: (entry: IAutoMovieScheduleEntry): void => {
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
        recordPlacedHumanActionEvents(person, entry);
      if (!overlay && entry.cut === undefined) return;
      if (overlay) humanPerformanceOverlaysFinish(person, entry);
      if (entry.cut !== undefined)
        humanPerformanceContactsCutHolds(person, entry.index, entry.end);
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
    ): number => {
      const where: IAutoMovieMotionHumanRefusal.IWhere =
        readHumanPerformanceWhere(self, intent);
      return AutoMovieMotionHumanRefusal.located(where, (): number =>
        prepareHumanScheduleAlignment(
          self,
          intent,
          instant,
          context,
          meetings,
          prefixes,
        )(
          target +
            readHumanScheduleLatency(self, intent, context, where),
        ),
      );
    },
  });
  if (result.success) return result.value;
  if (result.type === "callback") throw result.error;
  throw createHumanScheduleRefusal(
    result.error,
    (subject: string, capability: string): number =>
      readHumanPerformanceWhere(self, { subject, capability })
        .instance,
    (of: string, event: string): string | undefined => {
      const placed:
        | IAutoMovieMotionHumanPerformanceState.IPlacedSubject
        | undefined = findHumanAnchor(self, of);
      if (placed === undefined) return undefined;
      const lost: IAutoMovieScheduleCue | undefined =
        findAbandonedHumanActionEvent(
          placed,
          placed.end,
          event,
          result.site.ordinal ?? 0,
        );
      return lost === undefined
        ? undefined
        : describeUnplayedHumanActionEvent(of, lost, placed.end);
    },
  );
}

/** Read whether a subject has an authored overlay or layer, including waiting ones. */
function prepareAdditionalDisplay(
  { composition, layers }: IAutoMovieMotionHumanPerformance.IInput,
): (subject: string) => boolean {
  let overlays: ReadonlySet<string> | undefined;
  function collect(node: IAutoMovieComposition, subjects: Set<string>): void {
    if (node.type === "at") collect(node.part, subjects);
    else if (node.type !== "intent") {
      for (const part of node.parts) collect(part, subjects);
    } else if (node.intent.parameters?.over === true)
      subjects.add(node.intent.subject);
  }
  return (subject: string): boolean => {
    if ((layers?.[subject]?.length ?? 0) !== 0) return true;
    if (overlays === undefined) {
      const subjects: Set<string> = new Set();
      collect(composition, subjects);
      overlays = subjects;
    }
    return overlays.has(subject);
  };
}

/** Offer placed layer anchors as cue tracks to the resolver. */
function cuedLayers(
  self: IAutoMovieMotionHumanPerformanceState,
): IAutoMovieMotionHumanPerformanceState["cues"] {
  const cues: Record<string, readonly IAutoMovieScheduleCue[]> = {};
  for (const anchor of readHumanLayerAnchors(self, true))
    cues[anchor] = findHumanLayer(self, anchor)!.cues!;
  return cues;
}
