import type {
  AutoMovieMotionHumanChannel,
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanLayerWholeFilm,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanScheduledInstantSource,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { HumanPerformanceActionEvents } from "./HumanPerformanceActionEvents";
import { HumanSegmentClock } from "./HumanSegmentClock";
import {
  findHumanAnchor,
} from "../../internal/action-placement";
import { findHumanLayer } from "./findHumanLayer";
import { prepareHumanRamp } from "./prepareHumanRamp";
import { readHumanLayerAnchors } from "./readHumanLayerAnchors";

/*
 * The instants of a performance and the windows of its layers: an instant named
 * by film seconds, by an action's event, by a cue or by another layer, and a
 * scheduled layer placed between two of them.
 */
export namespace HumanPerformanceLayers {
  // Absolute film seconds can be read even before referenced actions are
  // placed. A bare number and a saved untagged reference take their tags.
  export function clock(
    at: AutoMovieMotionHumanScheduledInstant,
  ): IAutoMovieMotionHumanScheduledInstantSource {
    if (typeof at === "number") return { type: "film", time: at };
    if (at.type === undefined) return { ...at, type: "reference" };
    return at;
  }

  /*
   * The film second of an instant: a second as given, or a named instant of an
   * anchored action or of a cue track. An action contributes only the events
   * it plays within its realized interval, including its exact cut instant.
   * Parameter input: The instant.
   * Parameter entries: Earlier schedule entries available while placing an action.
   * Returns: The film second.
   * When nothing is anchored or tracked under the name,
   * or it has no such event.
   */
  export function instant(
    self: IAutoMovieMotionHumanPerformanceState,
    input: AutoMovieMotionHumanScheduledInstant,
    entries?: readonly IAutoMovieScheduleEntry[],
  ): number {
    const at: IAutoMovieMotionHumanScheduledInstantSource = clock(input);
    if (at.type === "film") return at.time;
    const placed = findHumanAnchor(self, at.of);
    // A layer's instants are known once its window is placed; a layer later
    // in a person's list, or one that waits for an action, is not placed
    // yet when an earlier window asks for it.
    const waiting: readonly IAutoMovieScheduleCue[] | undefined =
      findHumanLayer(self, at.of)?.cues;
    const track: readonly IAutoMovieScheduleCue[] | undefined =
      self.cues[at.of] ??
      (waiting === undefined || waiting.length === 0 ? undefined : waiting);
    if (placed === undefined && track === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "of",
        value: at.of,
        feasible: {
          kind: "alternatives",
          values: [
            ...self.anchors.map(({ id }): string => id),
            ...Object.keys(self.cues),
            ...readHumanLayerAnchors(self, true),
          ],
        },
        reason:
          waiting === undefined
            ? `nothing is anchored ${at.of}, and no cue track or layer has that name`
            : `the layer anchored ${at.of} is not placed yet: its window waits for an action, or it comes later in its person's layers`,
        fix:
          waiting === undefined
            ? "name an action's anchor, a cue track or an anchored layer"
            : "name a layer given earlier in the list, or give that layer a window of film seconds and cue instants",
      });
    const entry: IAutoMovieScheduleEntry | undefined =
      placed === undefined
        ? undefined
        : (entries ?? self.schedule?.entries)?.find(
            (e: IAutoMovieScheduleEntry): boolean => e.index === placed.entry,
          );
    let events: readonly IAutoMovieScheduleCue[] = track ?? [];
    let lost: IAutoMovieScheduleCue | undefined;
    let stopped: number = 0;
    if (placed !== undefined) {
      const start: number = placed.entryTime;
      const end: number =
        entry === undefined
          ? placed.end
          : (self.clipped[entry.index] ?? entry.end);
      if (at.event === undefined) {
        const contact: number | undefined = entry?.contact;
        return (
          (contact !== undefined && contact >= start && contact <= end
            ? contact
            : start) + (at.offset ?? 0)
        );
      }
      events = [
        { name: "start", time: start },
        ...HumanPerformanceActionEvents.played(placed, end, entry?.events),
        { name: "end", time: end },
      ];
      stopped = end;
      lost = HumanPerformanceActionEvents.abandoned(
        placed,
        end,
        at.event,
        at.index ?? 0,
        entry?.events,
      );
    }
    const found: IAutoMovieScheduleCue | undefined = events.filter(
      (e: IAutoMovieScheduleCue): boolean => e.name === at.event,
    )[at.index ?? 0];
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "event",
        value:
          at.index === undefined ? at.event : `${at.event} (index ${at.index})`,
        feasible: {
          kind: "alternatives",
          values: events
            .map((e: IAutoMovieScheduleCue): string => e.name)
            .filter(
              (name: string, i: number, all: readonly string[]): boolean =>
                all.indexOf(name) === i,
            ),
        },
        // A planned event the realized action never reaches is abandoned,
        // not misspelled: say when the action stopped before it.
        reason:
          lost === undefined
            ? `${at.of} has no such instant`
            : HumanPerformanceActionEvents.unplayed(at.of, lost, stopped),
        fix:
          lost === undefined
            ? "name one of its events, or a lower index of a repeated one"
            : HumanPerformanceActionEvents.REPLAY,
      });
    return found.time + (at.offset ?? 0);
  }

  /*
   * A layer window's own named instants: it starts coming in at `onset`, is
   * fully in at `full`, starts going out at `offset` and is gone at `end`. The
   * fade is the one the window is displayed with: the one asked, an overlay's
   * (`HumanSegmentClock.FADE`) when none is, and never more than half the window.
   */
  export function instants(
    start: number,
    end: number,
    fade: number | undefined,
  ): IAutoMovieScheduleCue[] {
    const ramp: number = Math.max(
      0,
      Math.min(fade ?? HumanSegmentClock.FADE, (end - start) / 2),
    );
    return [
      { name: "onset", time: start },
      { name: "full", time: start + ramp },
      { name: "offset", time: end - ramp },
      { name: "end", time: end },
    ];
  }

  /*
   * A layer's window in film seconds, refused where one of the person's
   * actions holds a channel it writes. Whole-film tracks that reach the end
   * of the film hold through its final display.
   */
  export function window(
    self: IAutoMovieMotionHumanPerformanceState,
    person: IAutoMovieMotionHumanSegment.IPerson,
    scheduled:
      | IAutoMovieMotionHumanLayer.IScheduled
      | IAutoMovieMotionHumanLayerWholeFilm,
  ): IAutoMovieMotionHumanSegment.ILayered {
    const wholeFilm: boolean = scheduled.type === "wholeFilm";
    const start: number =
      scheduled.start === undefined
        ? 0
        : HumanPerformanceLayers.instant(self, scheduled.start);
    const end: number =
      scheduled.end === undefined
        ? self.schedule.end
        : HumanPerformanceLayers.instant(self, scheduled.end);
    const layer: IAutoMovieMotionHumanLayer =
      scheduled.type === "factory"
        ? scheduled.factory({ start: start, end: end })
        : typeof scheduled.layer === "function"
          ? scheduled.layer({ start: start, end: end })
          : scheduled.layer;
    function located(
      refusal: IAutoMovieMotionHumanRefusal.IProps,
    ): IAutoMovieMotionHumanRefusal {
      return new AutoMovieMotionHumanRefusal({
        performer: person.performer.subject,
        ...refusal,
      });
    }
    if (end <= start)
      throw located({
        kind: "parameter",
        axis: "layers",
        value: layer.name,
        reason: `the layer ${layer.name} would run from ${start.toFixed(2)} s to ${end.toFixed(2)} s`,
        fix: "end the layer after it starts",
      });
    const fade: number = Math.min(
      scheduled.fade ?? (wholeFilm ? 0 : HumanSegmentClock.FADE),
      (end - start) / 2,
    );
    for (const segment of person.segments) {
      const D: number = segment.motion.end;
      for (const contact of segment.motion.contacts) {
        const held: AutoMovieMotionHumanChannel[] =
          contact.part === "leftHand" || contact.part === "rightHand"
            ? contact.part === "leftHand"
              ? ["leftHand", "leftArm"]
              : ["rightHand", "rightArm"]
            : contact.part === "leftUpperArm" || contact.part === "leftLowerArm"
              ? ["leftArm"]
              : contact.part === "rightUpperArm" ||
                  contact.part === "rightLowerArm"
                ? ["rightArm"]
                : contact.part === "leftFoot"
                  ? ["leftLeg"]
                  : contact.part === "rightFoot"
                    ? ["rightLeg"]
                    : [];
        const taken: AutoMovieMotionHumanChannel[] = held.filter(
          (c: AutoMovieMotionHumanChannel): boolean =>
            layer.channels?.includes(c) === true,
        );
        const since: number = Math.max(
          start,
          segment.entryTime,
          segment.offset + contact.start * D,
        );
        const until: number = Math.min(
          end,
          segment.end,
          segment.offset + contact.end * D,
        );
        if (taken.length !== 0 && until > since + 1e-9)
          throw located({
            kind: "channel",
            axis: "layers",
            value: layer.name,
            reason: `the layer ${layer.name} writes ${taken.join(", ")}, which ${segment.name} holds by a ${contact.kind} of the ${contact.part} from ${since.toFixed(2)} s to ${until.toFixed(2)} s`,
            fix: "end the layer before that contact or start it after, or use a layer that leaves that limb alone",
          });
      }
    }
    if (scheduled.anchor !== undefined) {
      if (findHumanAnchor(self, scheduled.anchor) !== undefined)
        throw located({
          kind: "parameter",
          axis: "layers",
          value: scheduled.anchor,
          reason: `the layer anchor ${scheduled.anchor} is also the anchor of an action, so an instant of that name would be ambiguous`,
          fix: "give the layer a name no action is anchored under",
        });
      findHumanLayer(self, scheduled.anchor)!.cues =
        HumanPerformanceLayers.instants(start, end, scheduled.fade);
    }
    const part: IAutoMovieMotionHumanPreparedPart = layer.prepare(
      {
        ...person.layer,
        actions: (): readonly IAutoMovieMotionHumanLayer.IAction[] =>
          person.segments.map(HumanPerformanceActionEvents.action),
        random: (channel: string): ReturnType<typeof HumanSkill.stream> =>
          HumanSkill.stream(
            person.skill,
            person.performer.subject,
            `layer:${layer.name}`,
            0,
            channel,
          ),
      },
      { start: start, end: end },
    );
    if (part.tracks.length === 0) return { layer, start, end, fade, part };
    const mask: ReturnType<typeof prepareHumanRamp> = prepareHumanRamp(
      start,
      end,
      fade,
    );
    return {
      layer,
      start: start,
      end: end,
      fade,
      part: {
        ...part,
        tracks: part.tracks.map(
          (
            track: IAutoMovieMotionHumanPreparedTrack,
          ): IAutoMovieMotionHumanPreparedTrack => {
            const first: number = Math.max(track.start, start);
            // As with placed action tracks, an open end keeps the terminal
            // sample in the evaluator's half-open interval.
            return {
              ...track,
              start: first,
              end:
                wholeFilm && first < end && track.end >= end
                  ? Infinity
                  : Math.min(track.end, end),
              mask,
            };
          },
        ),
      },
    };
  }
}
