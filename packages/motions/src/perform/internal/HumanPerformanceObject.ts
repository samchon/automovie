import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineMotionProfile,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionProfile,
  IAutoMovieMotionPropDrive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerformanceLayers } from "./HumanPerformanceLayers";
import { humanPreparationReads } from "./humanPreparationReads";

/*
 * The state of the props' articulations over the film: what the acts drive
 * (`IHumanActionPlan.drives`) and what the props run themselves
 * (`IHumanProp.tracks`), as one input per coupled degree at each second, and a
 * prop's contacts posed at that state.
 *
 * At a second, a coupled degree of freedom is set by the latest drive or track
 * that has begun: inside its window it gives its own travel, after the window
 * its last travel holds, as a released prop stays where it was released; one
 * nothing has begun to move stays at rest. Its state keeps that writer's own
 * coordinate, replacing an earlier writer of another coordinate of the same
 * degree. Two drives of one independent degree of freedom that overlap in time
 * are refused, naming both actions, because no rule says which hand wins. This
 * is the smart-object coupling of Kallmann and Thalmann (1999, Modeling Objects
 * for Interaction Tasks): the object declares how it moves, the act drives it.
 */
export namespace HumanPerformanceObject {
  /*
   * Every writer of a prop's articulations in film order, with its independent
   * degree resolved once: each placed action's drives, clipped to its active
   * span, and the prop's own tracks from their instants: those the performance
   * prepared once every action and its final clipped end was placed, or, while
   * the schedule is resolved, those placed now.
   * Parameter self: The performance.
   * Parameter prop: The prop.
   * Returns: The writers, by their start.
   */
  export function writers(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
  ): readonly IAutoMovieMotionHumanPerformanceState.IWriter[] {
    return self.writers.get(prop.subject) ?? collect(self, prop);
  }

  /*
   * Collect a prop's writers from the placed actions and its tracks
   * (writers): what the performance prepares.
   * Parameter self: The performance.
   * Parameter prop: The prop.
   * Returns: The writers, by their start.
   */
  export function collect(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
  ): IAutoMovieMotionHumanPerformanceState.IWriter[] {
    const out: IAutoMovieMotionHumanPerformanceState.IWriter[] = [];
    const byId: ReadonlyMap<string, IAutoMovieAffordance> = new Map(
      (prop.affordances ?? []).map(
        (a: IAutoMovieAffordance): [string, IAutoMovieAffordance] => [a.id, a],
      ),
    );
    for (const person of self.people.values())
      for (const segment of [...person.segments, ...person.overlays])
        for (const drive of segment.plan.drives ?? []) {
          if (drive.prop !== prop.subject) continue;
          const duration: number = segment.plan.duration;
          const from: number = Math.max(
            segment.entryTime,
            segment.start + drive.from * duration,
          );
          const to: number = Math.min(
            segment.end,
            segment.start + drive.to * duration,
          );
          if (to < from) continue;
          // The writer is that performer's action as placed: a read of them
          // for the preparation that traces its readers.
          humanPreparationReads.performer(self, person.performer.subject);
          const own: IAutoMovieMotionPropDrive = drive;
          out.push({
            articulation: own.articulation,
            leader:
              AutoMovieEngineAffordanceArticulation.leader(
                byId,
                own.articulation,
              ) ?? own.articulation,
            from,
            to,
            travel: (seconds: number): number =>
              own.travel(seconds - segment.start),
            source: { ...segment, subject: person.performer.subject },
          });
        }
    // The joints the actions drive through closed profiles, on each action's
    // own seconds, clipped to its active span like a drive.
    for (const person of self.people.values())
      for (const segment of [...person.segments, ...person.overlays])
        for (const drive of segment.plan.joints ?? []) {
          if (drive.joint.entity !== prop.subject) continue;
          const planned: IAutoMovieMotionProfile.IPlan = profile(drive.profile);
          const from: number = Math.max(
            segment.entryTime,
            segment.start + planned.start,
          );
          const to: number = Math.min(segment.end, segment.start + planned.end);
          if (to < from) continue;
          humanPreparationReads.performer(self, person.performer.subject);
          const articulation: string = drive.joint.link;
          out.push({
            articulation,
            leader:
              AutoMovieEngineAffordanceArticulation.leader(byId, articulation) ??
              articulation,
            from,
            to,
            travel: (seconds: number): number =>
              planned.at(seconds - segment.start).value,
            source: { ...segment, subject: person.performer.subject },
          });
        }
    for (const track of prop.tracks ?? []) {
      const from: number = HumanPerformanceLayers.instant(self, track.start);
      out.push({
        articulation: track.articulation,
        leader:
          AutoMovieEngineAffordanceArticulation.leader(
            byId,
            track.articulation,
          ) ?? track.articulation,
        from,
        to: from + (track.duration ?? Infinity),
        travel: (seconds: number): number => track.travel(seconds - from),
      });
    }
    out.sort(
      (
        a: IAutoMovieMotionHumanPerformanceState.IWriter,
        b: IAutoMovieMotionHumanPerformanceState.IWriter,
      ): number => a.from - b.from,
    );
    return out;
  }

  /*
   * One input per coupled degree of freedom moved by a film second, in its
   * latest writer's coordinate. A new writer replaces the old coordinate; after
   * its end its last travel holds. Other degrees start at rest.
   * Parameter self: The performance.
   * Parameter prop: The prop.
   * Parameter seconds: Film seconds.
   * Returns: Travel by articulation id.
   */
  export function state(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
    seconds: number,
  ): Record<string, number> {
    const prepared:
      | readonly IAutoMovieMotionHumanPerformanceState.IWriter[]
      | undefined = self.writers.get(prop.subject);
    return prepared === undefined
      ? travel(collect(self, prop), seconds)
      : indexed(prepared, seconds);
  }

  /*
   * The travel a prop's writers in film order give at a film second
   * (state): each independent degree in its latest begun writer's
   * coordinate, read within that writer's window and held at its end.
   * Parameter ordered: The writers, by their start.
   * Parameter seconds: Film seconds.
   * Returns: Travel by articulation id.
   */
  export function travel(
    ordered: readonly IAutoMovieMotionHumanPerformanceState.IWriter[],
    seconds: number,
  ): Record<string, number> {
    const out: Record<string, number> = {};
    const latest: Map<string, IAutoMovieMotionHumanPerformanceState.IWriter> =
      new Map();
    for (const w of ordered) {
      if (w.from > seconds) break;
      latest.set(w.leader, w);
    }
    for (const w of latest.values())
      out[w.articulation] = w.travel(Math.min(seconds, w.to));
    return out;
  }

  /*
   * A named point of a prop in the prop's own frame at a film second: where its
   * posed contact is when something has moved the prop's parts, its rest place
   * otherwise.
   * Parameter self: The performance.
   * Parameter prop: The prop.
   * Parameter id: The point's name.
   * Parameter seconds: Film seconds.
   * Returns: The point and its outward normal in the prop's frame, or undefined
   * when the prop has no such point.
   */
  export function point(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
    id: string,
    seconds: number,
  ): IPointResult | undefined {
    const rest = prop.points[id];
    if (rest === undefined) return rest;
    const posed: IAutoMovieMotionHumanProp.IPosed | undefined = driven(
      self,
      prop,
      seconds,
    );
    if (posed === undefined) return rest;
    const found: IAutoMovieAffordance | undefined = posed.affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
    if (found === undefined) return rest;
    return {
      point: found.frame.translation,
      normal: AutoMovieEngineQuaternion.rotateVector(found.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
    };
  }

  /*
   * A prop posed at its state at a film second.
   * Parameter self: The performance.
   * Parameter prop: The prop, which articulates.
   * Parameter seconds: Film seconds.
   * Returns: The posed contacts and colliders.
   */
  export function pose(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
    seconds: number,
  ): IAutoMovieMotionHumanProp.IPosed {
    return prop.articulate!(state(self, prop, seconds));
  }

  /*
   * A prop posed at its state at a film second when something moves its
   * articulation, undefined otherwise. The writers are read once, which
   * matters while the schedule is placed and each read collects them.
   * Parameter self: The performance.
   * Parameter prop: The prop.
   * Parameter seconds: Film seconds.
   * Returns: The posed contacts and colliders, or undefined for a prop no
   * writer moves or one without articulation.
   */
  export function driven(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
    seconds: number,
  ): IAutoMovieMotionHumanProp.IPosed | undefined {
    if (prop.articulate === undefined) return undefined;
    const prepared:
      | readonly IAutoMovieMotionHumanPerformanceState.IWriter[]
      | undefined = self.writers.get(prop.subject);
    if (prepared !== undefined)
      return prepared.length === 0
        ? undefined
        : prop.articulate(indexed(prepared, seconds));
    const placed: readonly IAutoMovieMotionHumanPerformanceState.IWriter[] =
      collect(self, prop);
    return placed.length === 0
      ? undefined
      : prop.articulate(travel(placed, seconds));
  }

  /*
   * Admit the placed performance's drives: two drives of one independent degree
   * of freedom of one prop that overlap in time are refused, naming both
   * actions, and a drive whose travel leaves its articulation's range is
   * refused where the prop poses it, with the action and the second.
   * Parameter self: The placed performance.
   * A `cut` refusal for overlapping drives; a
   * `parameter` refusal for a travel out of range.
   */
  export function admit(self: IAutoMovieMotionHumanPerformanceState): void {
    for (const prop of self.props.values()) {
      const all: readonly IAutoMovieMotionHumanPerformanceState.IWriter[] =
        writers(self, prop);
      const driven: IAutoMovieMotionHumanPerformanceState.IWriter[] =
        all.filter(
          (w: IAutoMovieMotionHumanPerformanceState.IWriter): boolean =>
            w.source !== undefined,
        );
      for (let i: number = 0; i < driven.length; i++)
        for (let j: number = i + 1; j < driven.length; j++) {
          const a: IAutoMovieMotionHumanPerformanceState.IWriter = driven[i]!;
          const b: IAutoMovieMotionHumanPerformanceState.IWriter = driven[j]!;
          // The writers run by their start, so no later one meets this one
          // either.
          if (b.from >= a.to) break;
          if (a.leader !== b.leader) continue;
          throw new AutoMovieMotionHumanRefusal({
            kind: "cut",
            performer: b.source!.subject,
            act: b.source!.name,
            axis: "drives",
            value: `${prop.subject}.${a.leader}`,
            feasible: {
              kind: "range",
              minimum: Math.ceil(a.to * 1000) / 1000,
              maximum: null,
              unit: "s",
            },
            reason: `${a.source!.subject}'s ${a.source!.name} drives ${prop.subject}'s ${a.articulation} from ${a.from.toFixed(2)} s to ${a.to.toFixed(2)} s, and ${b.source!.subject}'s ${b.source!.name} drives it from ${b.from.toFixed(2)} s, while the first still does`,
            fix: `start ${b.source!.name} after ${a.source!.name} lets go of ${a.articulation}`,
          });
        }
      if (prop.articulate === undefined) continue;
      for (const w of driven)
        for (const at of [w.from, w.to])
          try {
            // The writers collected above are the state's own.
            prop.articulate(travel(all, at));
          } catch (error) {
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              performer: w.source!.subject,
              act: w.source!.name,
              axis: "drives",
              value: w.travel(at),
              reason: `${w.source!.name} drives ${prop.subject}'s ${w.articulation} to ${w.travel(at).toFixed(3)} at ${at.toFixed(2)} s, which the prop refuses: ${(error as Error).message}`,
              fix: `drive ${w.articulation} within its range`,
            });
          }
    }
  }
}

/*
 * The prepared writers of one prop grouped by independent degree: each
 * degree's writers in film order, and the degrees in the order their first
 * writer starts, which is the order the linear read meets them.
 */
interface IWriterIndex {
  degrees: readonly (readonly IAutoMovieMotionHumanPerformanceState.IWriter[])[];
}

const indexes: WeakMap<
  readonly IAutoMovieMotionHumanPerformanceState.IWriter[],
  IWriterIndex
> = new WeakMap();

/*
 * The travel of a prop's prepared writers at a film second, equal to
 * `HumanPerformanceObject.travel` over the same writers: each degree's
 * rightmost begun writer, found by bisection, with the same key order.
 */
function indexed(
  ordered: readonly IAutoMovieMotionHumanPerformanceState.IWriter[],
  seconds: number,
): Record<string, number> {
  let index: IWriterIndex | undefined = indexes.get(ordered);
  if (index === undefined) {
    const degrees: Map<
      string,
      IAutoMovieMotionHumanPerformanceState.IWriter[]
    > = new Map();
    for (const w of ordered) {
      const list: IAutoMovieMotionHumanPerformanceState.IWriter[] | undefined =
        degrees.get(w.leader);
      if (list === undefined) degrees.set(w.leader, [w]);
      else list.push(w);
    }
    index = { degrees: [...degrees.values()] };
    indexes.set(ordered, index);
  }
  const out: Record<string, number> = {};
  for (const list of index.degrees) {
    // The last writer whose start is not after the second.
    let low: number = 0;
    let high: number = list.length;
    while (low < high) {
      const middle: number = (low + high) >>> 1;
      if (list[middle]!.from > seconds) high = middle;
      else low = middle + 1;
    }
    if (low === 0) continue;
    const w: IAutoMovieMotionHumanPerformanceState.IWriter = list[low - 1]!;
    out[w.articulation] = w.travel(Math.min(seconds, w.to));
  }
  return out;
}

/*
 * The record of `IPointResult`'s site.
 */
type IPointResult = { point: IAutoMovieVector3; normal: IAutoMovieVector3 };

/*
 * A drive's profile, planned once per profile record.
 */
function profile(
  given: IAutoMovieMotionProfile,
): IAutoMovieMotionProfile.IPlan {
  let planned: IAutoMovieMotionProfile.IPlan | undefined = PROFILES.get(given);
  if (planned === undefined) {
    planned = AutoMovieEngineMotionProfile.prepare(given);
    PROFILES.set(given, planned);
  }
  return planned;
}

/*
 * The planned profiles, by the drive's profile record.
 */
const PROFILES: WeakMap<
  IAutoMovieMotionProfile,
  IAutoMovieMotionProfile.IPlan
> = new WeakMap();
