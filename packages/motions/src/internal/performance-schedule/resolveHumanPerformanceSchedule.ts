import { AutoMovieCoreSchedule } from "@automovie/core";
import type {
  IAutoMovieComposition,
  IAutoMovieError,
  IAutoMovieIntent,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePreparationHost,
  IAutoMovieSchedule,
  IAutoMovieScheduleAlignment,
  IAutoMovieScheduleContext,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleEntry,
  IAutoMovieScheduleError,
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
import type { IHumanMotionAbortFinding } from "../human-refusal-diagnostics/IHumanMotionAbortFinding";
import type { IHumanMotionAbortPlace } from "../human-refusal-diagnostics/IHumanMotionAbortPlace";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/isHumanMotionAbort";
import { recordHumanMotionFinding } from "../human-refusal-diagnostics/recordHumanMotionFinding";
import { recordHumanRefusal } from "../human-refusal-diagnostics/recordHumanRefusal";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { IMotionScheduleBinding } from "../motion-compiler/trace/IMotionScheduleBinding";
import type { IMotionScheduleTrace } from "../motion-compiler/trace/IMotionScheduleTrace";
import { prepareScheduleTrace } from "../motion-compiler/trace/prepareScheduleTrace";
import { describeUnplayedHumanActionEvent } from "../performance-cues/describeUnplayedHumanActionEvent";
import { findAbandonedHumanActionEvent } from "../performance-cues/findAbandonedHumanActionEvent";
import { recordPlacedHumanActionEvents } from "../performance-cues/recordPlacedHumanActionEvents";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IAlignedArmSlot } from "./IAlignedArmSlot";
import type { IHumanScheduleActiveSpan } from "./IHumanScheduleActiveSpan";
import { createHumanScheduleRefusal } from "./createHumanScheduleRefusal";
import { prepareDroppedHumanHolds } from "./prepareDroppedHumanHolds";
import { prepareHumanScheduleAlignment } from "./prepareHumanScheduleAlignment";
import { readHumanScheduleLatency } from "./readHumanScheduleLatency";
import { readHumanScheduleProximity } from "./readHumanScheduleProximity";
import { cuedLayers } from "./resolve-human-performance-schedule/cuedLayers";
import { prepareAdditionalDisplay } from "./resolve-human-performance-schedule/prepareAdditionalDisplay";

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
  explanation?: IMotionScheduleBinding,
  reuseAlignedArms: boolean = true,
): IAutoMovieSchedule {
  const observe = (globalThis as IAutoMoviePreparationHost).__automovieMotionPhase;
  const arms: IAlignedArmSlot = {};
  const tracing: IMotionScheduleTrace | undefined =
    explanation && prepareScheduleTrace(explanation);
  const certifiedStops: Map<IAutoMovieIntent, IAutoMovieMotionHumanSegment> =
    new Map();
  // Each performer's composed prefix, as this resolution's last append left it.
  const prefixes: Map<IAutoMovieMotionHumanSegment.IPerson, IHumanPlacedPrefix> =
    new Map();
  const additionalDisplay: (subject: string) => boolean =
    prepareAdditionalDisplay(composition, input.layers);
  // Cut errors come from the timing callback too. Record them with the
  // attempted placement before the next action at the same film second.
  const recorded: Set<IAutoMovieMotionError | IAutoMovieError.Mapper["schedule"]> = new Set();
  const missing: Map<string, IAutoMovieMotionError.IDroppedAction> = new Map();
  const holdCause = prepareDroppedHumanHolds();
  const result = AutoMovieCoreSchedule.resolveResult(composition, {
    skipUnplaced(
      error: IAutoMovieScheduleError,
      site: IAutoMovieScheduleSite,
    ): boolean {
      if (error.subject !== undefined)
        readHumanPerformancePerson(self, error.subject);
      const finding: IAutoMovieMotionError | undefined = diagnose(error, site.ordinal);
      if (finding === undefined || self.diagnostics === undefined) return false;
      const node: IAutoMovieComposition = site.placement;
      const root: IAutoMovieMotionError.IDroppedAction | undefined =
        node.type === "at" && error.kind === "anchor" ? missing.get(node.anchor) : undefined;
      if (node.type === "at" && root !== undefined)
        skipDependent(node.part, root);
      addFinding({ ...finding, source: error, ...(root === undefined ? {} : { causedBy: root }) }, site.start);
      tracing?.refused(root);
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
      const notify: IAutoMoviePreparationHost["__automovieMotionProgress"] =
        (globalThis as IAutoMoviePreparationHost).__automovieMotionProgress;
      const started: number = notify === undefined ? 0 : performance.now();
      try {
        notify?.({ type: "action", performer: intent.subject, act: intent.capability });
        const placed: ReturnType<ReturnType<typeof preparePlaceHumanIntent>> = preparePlaceHumanIntent(
          self,
          intent,
          context.entries,
          false,
          meetings,
          prefixes,
          context.checkCut,
          context.reserveEntry,
          tracing?.current(),
          reuseAlignedArms ? arms : undefined,
        )(context.start);
        // A dependent alignment can refuse at this same second. Keep the
        // producer finding in the order the placements actually attempted.
        if (!placed.success) {
          let root: IAutoMovieMotionError.IDroppedAction | undefined;
          const first = placed.errors[0];
          const origin: IAutoMovieMotionError.IDroppedAction = {
            performer: intent.subject,
            act: intent.capability,
            instance: first?.domain === "motion" && first.instance > 0
              ? first.instance
              : readHumanPerformanceWhere(self, intent).instance,
            ...(intent.anchor === undefined ? {} : { anchor: intent.anchor }),
          };
          const person = readHumanPerformancePerson(self, intent.subject);
          for (const finding of placed.errors) {
            const cause: IAutoMovieMotionError.IDroppedAction | undefined =
              finding.domain === "motion"
                ? (finding.causedBy ?? holdCause(person, context.start, finding, origin))
                : finding.kind === "anchor"
                  ? missing.get(String(finding.value))
                  : undefined;
            root ??= cause;
            collect(finding, context.start, cause);
            recorded.add(finding);
          }
          if (intent.anchor !== undefined)
            missing.set(intent.anchor, root ?? origin);
          // A grip can supply entry state without publishing a named cue.
          tracing?.refused(root, origin);
        } else if (intent.anchor !== undefined) missing.delete(intent.anchor);
        return placed;
      } finally {
        self.demand = outer;
        self.horizon = outerHorizon;
        self.demandAnchor = outerAnchored;
        self.meeting = outerMeeting;
        notify?.({
          type: "action",
          performer: intent.subject,
          act: intent.capability,
          milliseconds: performance.now() - started,
        });
      }
    },
    until: (
      intent: IAutoMovieIntent,
      placed: IHumanScheduleActiveSpan,
    ): number | undefined => {
      if (self.placement?.recorded !== undefined)
        self.placement.unrecordedSubjects?.add(intent.subject);
      const finish = observe?.("proximity", intent.subject, intent.capability);
      try {
        return readHumanScheduleProximity(
          self,
          intent,
          placed,
          additionalDisplay,
          certifiedStops,
        );
      } catch (error) {
        if (!isHumanMotionAbort(error) || error.structural) throw error;
        recordHumanRefusal(self,
          error.locate(readHumanPerformanceWhere(self, intent)),
        );
        tracing?.refused();
        return undefined;
      } finally {
        finish?.();
      }
    },
    state: (entry: IAutoMovieScheduleEntry): void => {
      const finish = observe?.("state", entry.subject, entry.intent.capability);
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
          for (
            const finding of
            humanPerformanceOverlaysFinish(self, person, entry)
          ) {
            const located: IAutoMovieMotionError = {
              ...finding,
              performer: finding.performer || where.performer,
              act: finding.act || where.act,
              instance: finding.instance || where.instance,
            };
            addFinding(located, finding.location?.filmTime ?? entry.end);
            if (tracing && located.severity === "error")
              tracing.refused(located.causedBy);
          }
        }
        if (entry.cut !== undefined)
          humanPerformanceContactsCutHolds(person, entry.index, entry.end).apply();
      } catch (error) {
        if (!isHumanMotionAbort(error) || error.structural) throw error;
        recordHumanRefusal(
          self, error.locate(readHumanPerformanceWhere(self, entry.intent)),
          entry.end,
        );
        tracing?.refused();
      } finally {
        finish?.();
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
      const finish = observe?.("alignment", intent.subject, intent.capability);
      delete arms.pending;
      const trial: IAlignedArmSlot = {};
      try {
        const aligned = prepareHumanScheduleAlignment(
          self,
          intent,
          instant,
          context,
          meetings,
          prefixes,
          reuseAlignedArms ? trial : undefined,
        )(target + readHumanScheduleLatency(self, intent, context, where));
        if (!aligned.success) {
          for (const finding of aligned.errors) collect(finding, target);
          for (const warning of aligned.warnings ?? [])
            collect(warning, target);
          tracing?.refused();
          return undefined;
        }
        if (trial.pending?.start === aligned.value)
          arms.pending = trial.pending;
        return aligned.value;
      } catch (error) {
        if (!isHumanMotionAbort(error) || error.structural) throw error;
        if (findHumanPerson(self, intent.subject) === undefined) throw error;
        recordHumanRefusal(self, error.locate(where), target);
        tracing?.refused();
        return undefined;
      } finally {
        finish?.();
      }
    },
  }, tracing?.callback);
  delete arms.pending;
  // Delayed object keys and layers can ask for an instant only after
  // placement. Keep the producer identity without retaining its trial.
  if (missing.size > 0) self.droppedAnchors = missing;
  else delete self.droppedAnchors;
  for (const warning of result.warnings ?? []) collect(warning);
  if (result.success) return result.value;
  for (const finding of result.errors) {
    if (recorded.has(finding)) continue;
    if (tracing && finding.domain === "schedule" && finding.kind !== "callback")
      tracing.final(finding.site);
    collect(finding);
  }
  return result.value ?? { entries: [], end: 0 };

  // A skipped subtree cannot publish its anchors. Adjacent actions on the
  // same performer can refuse independently of this cue.
  function skipDependent(
    node: IAutoMovieComposition,
    root: IAutoMovieMotionError.IDroppedAction,
  ): void {
    if (node.type === "intent") {
      if (node.intent.anchor !== undefined)
        missing.set(node.intent.anchor, root);
    } else if (node.type === "at") skipDependent(node.part, root);
    else for (const part of node.parts) skipDependent(part, root);
  }

  function collect(
    finding: IAutoMovieMotionError | IAutoMovieError.Mapper["schedule"],
    observed?: number,
    cause?: IAutoMovieMotionError.IDroppedAction,
  ): void {
    if (finding.domain === "motion") {
      addFinding(
        cause === undefined ? finding : { ...finding, causedBy: cause },
        finding.location?.filmTime ?? observed ?? 0,
      );
      return;
    }
    const filmTime: number = observed ?? finding.site.start;
    if (finding.kind === "callback") {
      const stopped: unknown = finding.value;
      if (isHumanMotionAbort(stopped)) {
        if (stopped.structural) throw stopped;
        const errors: readonly IHumanMotionAbortFinding[] = stopped.findings ??
          [{ refusal: stopped }];
        for (const error of errors)
          addFinding(toHumanMotionError(error.refusal, error.time ?? filmTime, error.point), filmTime);
        return;
      }
      if (stopped instanceof Error) throw stopped;
      addFinding(
        toHumanMotionError(
          {
            kind: "rule",
            axis: finding.path,
            value: stopped,
            reason: finding.reason,
            fix: finding.fix,
            source: finding,
          },
          filmTime,
          finding.location?.point,
          finding.severity,
        ),
        filmTime,
      );
      return;
    }
    const diagnosed: IAutoMovieMotionError = diagnose(finding, finding.site.ordinal) ?? toHumanMotionError({
      kind: "parameter",
      performer: finding.subject,
      act: finding.capability,
      axis: finding.path,
      value: finding.value,
      reason: finding.reason,
      fix: finding.fix,
    }, filmTime, finding.location?.point, finding.severity);
    addFinding(
      {
        ...diagnosed,
        severity: finding.severity,
        source: finding,
        ...(cause === undefined ? {} : { causedBy: cause }),
      },
      filmTime,
    );
  }

  function addFinding(finding: IAutoMovieMotionError, filmTime: number): void {
    recordHumanMotionFinding(
      self,
      finding.location?.filmTime === undefined
        ? { ...finding, location: { ...finding.location, filmTime } }
        : finding,
    );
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
      missing,
    );
  }
}
