import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineSchedule,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieComposition,
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanResponse,
  IAutoMovieMotionHumanSegment,
  IAutoMovieSchedule,
  IAutoMovieScheduleAlignment,
  IAutoMovieScheduleContext,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleEntry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanResponse } from "../../skill/internal/HumanResponse";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { HumanHitTrack } from "./HumanHitTrack";
import { HumanPerformanceActionEvents } from "./HumanPerformanceActionEvents";
import { HumanPerformanceContacts } from "./HumanPerformanceContacts";
import { HumanPerformanceOverlays } from "./HumanPerformanceOverlays";
import {
  prepareHumanPerformanceBones,
} from "../../internal/human-performance-reading/prepareHumanPerformanceBones";
import {
  readHumanPerformancePerson,
} from "../../internal/human-performance-reading/readHumanPerformancePerson";
import {
  findHumanAnchor,
  readHumanPerformanceWhere,
} from "../../internal/action-placement";
import { HumanScheduleRefusal } from "./HumanScheduleRefusal";
import { findHumanLayer } from "./findHumanLayer";
import { prepareHumanProximityImpact } from "./prepareHumanProximityImpact";
import { preparePlaceHumanIntent } from "../../internal/action-placement/preparePlaceHumanIntent";
import { readHumanLayerAnchors } from "./readHumanLayerAnchors";

/*
 * The composition resolved on the film clock: the engine's schedule resolver
 * given this performance's laws, the alignment of an action synced to an
 * instant, and the cut of an action at a proximity.
 */
export namespace HumanPerformanceSchedule {
  /*
   * Place the composition with the engine's resolver, every action planned by
   * its law. What the resolver cannot place (an anchor or an event the
   * composition names and does not have, an anchor used twice) reaches the
   * author as a located refusal with the names that exist.
   */
  export function resolve(
    self: IAutoMovieMotionHumanPerformanceState,
    input: IAutoMovieMotionHumanPerformance.IInput,
  ): IAutoMovieSchedule {
    const certifiedStops: Map<IAutoMovieIntent, IAutoMovieMotionHumanSegment> =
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
        placed: IResolvePlaced,
      ): number | undefined =>
        HumanPerformanceSchedule.proximity(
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
          HumanPerformanceActionEvents.record(person, entry);
        if (!overlay && entry.cut === undefined) return;
        if (overlay) HumanPerformanceOverlays.finish(person, entry);
        if (entry.cut !== undefined)
          HumanPerformanceContacts.cutHolds(person, entry.index, entry.end);
      },
      realizedEnd: (entry: IAutoMovieScheduleEntry): number | undefined =>
        self.clipped[entry.index],
      // A struck subject's hits are a track computed from what is placed.
      instants: (of: string): readonly IAutoMovieScheduleCue[] | undefined =>
        HumanHitTrack.instants(self, of),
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
          HumanPerformanceSchedule.prepareAlign(
            self,
            intent,
            instant,
            context,
          )(
            target +
              HumanPerformanceSchedule.latency(self, intent, context, where),
          ),
        );
      },
    });
    if (result.success) return result.value;
    if (result.type === "callback") throw result.error;
    throw HumanScheduleRefusal(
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
          HumanPerformanceActionEvents.abandoned(
            placed,
            placed.end,
            event,
            result.site.ordinal ?? 0,
          );
        return lost === undefined
          ? undefined
          : HumanPerformanceActionEvents.unplayed(of, lost, placed.end);
      },
    );
  }

  /*
   * The second an action must start at for one of its instants to fall on a
   * target second. The time to that instant depends on the state the action is
   * entered from, which depends on when it starts, so it is planned at the
   * start found so far until that settles. A measured bracket can recover a
   * start when the iteration oscillates. Only a plan whose event actually
   * reaches the target within CUT can use that bracket; nothing is placed.
   */
  export function prepareAlign(
    self: IAutoMovieMotionHumanPerformanceState,
    intent: IAutoMovieIntent,
    instant: string,
    context: IAutoMovieScheduleAlignment,
  ): (target: number) => number {
    const person: IAutoMovieMotionHumanSegment.IPerson =
      readHumanPerformancePerson(self, intent.subject);
    const previous: IAutoMovieMotionHumanSegment | undefined =
      intent.parameters?.over === true ? undefined : person.segments.at(-1);
    const floor: number = Math.max(0, previous?.entryTime ?? 0);
    const leadAt: (start: number) => number = prepareLead(
      self,
      intent,
      instant,
      context.entries,
    );
    return (target: number): number => {
      let start: number = target;
      let planned: number = target;
      let lead: number = 0;
      let early: number | undefined;
      let late: number | undefined;

      // Start with the fixed point: try the target minus the lead the previous
      // plan gave. Keep a measured bracket within the legal starts.
      const rounds: number =
        Math.ceil(Math.log2(Math.max(1, Math.abs(target - floor) / CUT))) + 1;
      let moved: number = Infinity;
      for (let round: number = 0; round < rounds; ++round) {
        planned = Math.max(floor, start);
        lead = leadAt(planned);
        start = target - lead;
        moved = Math.abs(Math.max(floor, start) - planned);
        if (moved === 0) break;
        if (planned < start && (late === undefined || planned < late))
          early = Math.max(early ?? planned, planned);
        if (planned > start && (early === undefined || planned > early))
          late = Math.min(late ?? planned, planned);
      }
      if (moved > CUT && early !== undefined && late !== undefined) {
        function errorAt(t: number): number {
          return t + leadAt(t) - target;
        }
        const before: number = errorAt(early);
        if (Math.abs(before) <= CUT) return early;
        const after: number = errorAt(late);
        if (Math.abs(after) <= CUT) return late;
        if (before < 0 && after > 0) {
          const candidate: number = AutoMovieEngineMath.bracketedRoot(
            (t: number): number => {
              const error: number = errorAt(t);
              return Math.abs(error) <= CUT ? 0 : error;
            },
            early,
            late,
            Number.EPSILON * Math.max(1, Math.abs(late)),
            rounds,
          );
          // A narrow sign bracket can enclose a discontinuity. Keep only the
          // exact trial whose recomputed event reaches the named instant.
          if (Math.abs(errorAt(candidate)) <= CUT) return candidate;
        }
      }
      if (moved > CUT)
        throw new AutoMovieMotionHumanRefusal({
          kind: "cut",
          axis: "sync",
          value: target,
          feasible: null,
          reason: `${intent.capability}'s time to its ${instant} changes with its start and did not settle: after ${rounds} rounds its start still moved ${moved.toExponential(2)} s`,
          fix: "sync it to an instant its performer reaches at rest, or give the action before it more time",
        });
      if (start < floor - 1e-9) {
        // The instants of the same name the anchor or track still offers: the
        // first one late enough is what the author can sync to instead.
        const anchor: IAutoMovieScheduleAlignment["anchor"] = context.anchor;
        const same: readonly IAutoMovieScheduleCue[] =
          anchor.event === undefined
            ? []
            : anchor.instants.filter(
                (cue: IAutoMovieScheduleCue): boolean =>
                  cue.name === anchor.event,
              );
        const earliest: number = same.findIndex(
          (cue: IAutoMovieScheduleCue): boolean =>
            cue.time + anchor.offset >= floor + lead - 1e-9,
        );
        throw new AutoMovieMotionHumanRefusal({
          kind: "cut",
          axis: "sync",
          value: target,
          feasible: {
            kind: "range",
            minimum: Math.ceil((floor + lead) * 1000) / 1000,
            maximum: null,
            unit: "s",
          },
          reason: `${intent.capability} takes ${lead.toFixed(2)} s to reach its ${instant}, so to put it at ${target.toFixed(2)} s it would start at ${start.toFixed(2)} s, before ${
            previous === undefined || floor === 0
              ? "the film begins"
              : `${previous.name} begins at ${floor.toFixed(2)} s`
          }`,
          fix:
            same.length === 0
              ? "sync it to an instant no earlier than the feasible minimum, or shorten what its performer does before it"
              : earliest < 0
                ? `none of the ${same.length} ${anchor.event} instants of ${anchor.of} is late enough: sync it to another anchor or track, or shorten what its performer does before it`
                : `sync it to ${anchor.event} index ${earliest} of ${anchor.of} (${same[earliest]!.time.toFixed(3)} s), the earliest it can meet, or shorten what its performer does before it`,
        });
      }
      return planned;
    };
  }

  /*
   * The drawn latency a synced action waits after its instant
   * (`AutoMovieMotionHumanChainCore.ISync.latency`), 0 for an action synced without one: the
   * performer's own draw (`HumanResponse.latency`), keyed by the performer, the
   * action's id, its occurrence and `latency`, and warned when the cue track
   * holds the instant's preparatory word (`AutoMovieMotionHumanCue.orders`).
   */
  export function latency(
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

  /*
   * How long an action takes to its instant, planned at a start, seconds; what
   * the planning of a mutual action records is taken back, and nothing is
   * placed.
   */
  function prepareLead(
    self: IAutoMovieMotionHumanPerformanceState,
    intent: IAutoMovieIntent,
    instant: string,
    entries: readonly IAutoMovieScheduleEntry[],
  ): (start: number) => number {
    const place: (start: number) => IAutoMovieIntentTiming =
      preparePlaceHumanIntent(self, intent, entries, true);
    return (start: number): number => {
      const meetings: number = self.meetings.length;
      const timings: number = self.timings.length;
      const timing: IAutoMovieIntentTiming = place(start);
      self.meetings.length = meetings;
      self.timings.length = timings;
      const second: number | undefined =
        (timing.events ?? []).find(
          (e: IAutoMovieMotionEvent): boolean => e.name === instant,
        )?.time ??
        (instant === "start" ? 0 : instant === "end" ? timing.duration : undefined);
      if (second === undefined)
        throw new AutoMovieMotionHumanRefusal({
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
        });
      return second;
    };
  }

  /*
   * The bracket width at which a proximity cut's second is taken, seconds: the
   * width the search it replaces reached, twenty halvings of a 24 Hz frame (`1
   * / 24 / 2 ** 20`, about 4e-8 s), so a cut is placed no more coarsely than
   * before.
   */
  export const CUT: number = 1 / 24 / 2 ** 20;

  /*
   * The share of the latest segment's active span at which a proximity cut
   * happens. Certified pelvis paths use the engine's continuous query.
   * Other displays use the 24 Hz grid and refine a bracketed
   * crossing with Illinois false position (`bracketedRoot`) to `CUT` seconds.
   */
  export function proximity(
    self: IAutoMovieMotionHumanPerformanceState,
    intent: IAutoMovieIntent,
    placed: IProximityPlaced,
    additionalDisplay: (subject: string) => boolean,
    certifiedStops: Map<IAutoMovieIntent, IAutoMovieMotionHumanSegment>,
  ): number | undefined {
    const until: IAutoMovieIntent.IUntil | undefined = intent.until;
    if (until?.type !== "proximity") return undefined;
    // Bound after narrowing: the hoisted `gap` below reads it.
    const cut: IAutoMovieIntent.IProximity = until.proximity;
    const person: IAutoMovieMotionHumanSegment.IPerson =
      readHumanPerformancePerson(self, intent.subject);

    // A proximity cut reads the carrier's reach; an overlay's is not found.
    if (intent.parameters?.over === true) return undefined;
    const segment: IAutoMovieMotionHumanSegment = person.segments.at(-1)!;
    const frame = person.performer.body.surfaces.regions[cut.effector];

    // Resolve the effector's bone from each required displayed posture.
    const demanded: readonly AutoMovieHumanoidBone[] = [frame.bone];
    const bones: ReturnType<typeof prepareHumanPerformanceBones> =
      prepareHumanPerformanceBones(self, intent.subject, demanded);
    const index: number = AutoMovieEngineBoneIndex[frame.bone];
    const place: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
        frame,
      );
    const aimCut: ReturnType<typeof segment.context.prepareAim> =
      segment.context.prepareAim(cut.target);
    function effector(t: number): IAutoMovieVector3 {
      return place(bones(t)[index]!).point;
    }
    function target(t: number): IAutoMovieVector3 {
      return aimCut(t).point;
    }
    function gap(t: number): number {
      return (
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(effector(t), target(t)),
        ) - cut.distance
      );
    }
    const end: number = placed.start + placed.duration;
    const precise: ReturnType<typeof prepareHumanProximityImpact> =
      prepareHumanProximityImpact(
        self,
        person,
        segment,
        cut,
        { start: placed.start, end },
        additionalDisplay,
        HumanPerformanceSchedule.CUT,
      );
    const impact = precise?.(effector, target);
    if (impact?.success === true) {
      // The engine searches [start, end). At the closing time an authored
      // track can leave the display, so measure that endpoint independently.
      if (impact.type === "clear" && !(gap(end) <= 0)) return undefined;
      certifiedStops.set(intent, segment);
      return impact.type === "clear"
        ? 1
        : (impact.time - placed.start) / placed.duration;
    }

    const step: number = 1 / 24;
    let previous: number = placed.start;
    let clear: number = gap(previous);
    if (clear <= 0) return 0;
    // The grid's last sample is the span's own end, so a gap that closes
    // inside the final partial step is still found.
    for (let k: number = 1; previous < end; k++) {
      const t: number = Math.min(end, placed.start + k * step);
      const reached: number = gap(t);
      if (reached <= 0) {
        // The cut is the latest second measured within the distance, the
        // bracket's near end, so the action is never cut while still short
        // of it. The two ends are the scan's own readings.
        const ends: readonly [number, number, number, number] = [
          previous,
          clear,
          t,
          reached,
        ];
        let within: number = t;
        AutoMovieEngineMath.bracketedRoot(
          (time: number): number => {
            if (time === ends[0]) return ends[1];
            if (time === ends[2]) return ends[3];
            const apart: number = gap(time);
            if (apart <= 0) within = time;
            return apart;
          },
          ends[0],
          ends[2],
          HumanPerformanceSchedule.CUT,
        );
        return placed.duration === 0
          ? 0
          : (within - placed.start) / placed.duration;
      }
      previous = t;
      clear = reached;
    }
    return undefined;
  }
}

/* A declared overlay or layer may still be unplaced during a proximity query. */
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

/*
 * The record of `IProximityPlaced`'s site.
 */
type IProximityPlaced = { start: number; duration: number };

/*
 * The record of `IAlign2`'s site.
 */

/*
 * The record of `IAlign`'s site.
 */

/*
 * The record of `IResolvePlaced`'s site.
 */
type IResolvePlaced = { start: number; duration: number };

/*
 * The anchored layers whose instants are known, as the resolver's cue tracks.
 */
function cuedLayers(
  self: IAutoMovieMotionHumanPerformanceState,
): IAutoMovieMotionHumanPerformanceState["cues"] {
  const cues: Record<string, readonly IAutoMovieScheduleCue[]> = {};
  for (const anchor of readHumanLayerAnchors(self, true))
    cues[anchor] = findHumanLayer(self, anchor)!.cues!;
  return cues;
}
