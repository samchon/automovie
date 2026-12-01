import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedScalar } from "./readPreparedScalar";
import { HumanPerformanceLayers } from "./HumanPerformanceLayers";
import { findHumanProp } from "./findHumanProp";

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
   * Returns: The reader of the writers, by their start, as they stand when read.
   */
  export function prepareWriters(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
  ): () => readonly IAutoMovieMotionHumanPerformanceState.IWriter[] {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, prop.subject);
    return state === undefined
      ? (): readonly IAutoMovieMotionHumanPerformanceState.IWriter[] => []
      : (): readonly IAutoMovieMotionHumanPerformanceState.IWriter[] =>
          state.writers();
  }

  /*
   * Collect a prop's writers from the placed actions and its tracks
   * (prepareWriters): what the performance prepares.
   * Parameter self: The performance.
   * Parameter prop: The prop.
   * Returns: The writers, by their start.
   */
  export function collect(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
  ): IAutoMovieMotionHumanPerformanceState.IWriter[] {
    const out: IAutoMovieMotionHumanPerformanceState.IWriter[] = [];
    for (const person of self.people)
      for (const segment of [...person.segments, ...person.overlays])
        for (const drive of segment.motion.drives) {
          if (drive.prop !== prop.subject) continue;
          const start: number = Math.max(
            segment.entryTime,
            segment.start + drive.travel.times[0]!,
          );
          const end: number = Math.min(
            segment.end,
            segment.start + drive.travel.times.at(-1)!,
          );
          if (end < start) continue;
          const travel: (t: number) => number = prepareReadPreparedScalar(
            drive.travel,
          );
          out.push({
            articulation: drive.articulation,
            leader:
              AutoMovieEngineAffordanceArticulation.leader(
                prop.affordances ?? [],
                drive.articulation,
              ) ?? drive.articulation,
            from: start,
            to: end,
            travel: (t: number): number => travel(t - segment.start),
            source: { ...segment, subject: person.performer.subject },
          });
        }
    for (const track of prop.tracks ?? []) {
      const start: number = HumanPerformanceLayers.instant(self, track.start);
      out.push({
        articulation: track.articulation,
        leader:
          AutoMovieEngineAffordanceArticulation.leader(
            prop.affordances ?? [],
            track.articulation,
          ) ?? track.articulation,
        from: start,
        to: start + (track.duration ?? Infinity),
        travel: (t: number): number => track.travel(t - start),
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
   * Returns: The reader of travel by articulation id at a film second.
   */
  export function prepareState(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
  ): (t: number) => Record<string, number> {
    const writers: () => readonly IAutoMovieMotionHumanPerformanceState.IWriter[] =
      prepareWriters(self, prop);
    return (t: number): Record<string, number> => prepareTravel(writers())(t);
  }

  /*
   * The travel a prop's writers in film order give at a film second
   * (prepareState): each independent degree in its latest begun writer's
   * coordinate, read within that writer's window and held at its end.
   * Parameter ordered: The writers, by their start.
   * Returns: The reader of travel by articulation id at a film second.
   */
  export function prepareTravel(
    ordered: readonly IAutoMovieMotionHumanPerformanceState.IWriter[],
  ): (t: number) => Record<string, number> {
    // Each degree's writers, by their start, the degrees by their first writer.
    const degrees: readonly (readonly IAutoMovieMotionHumanPerformanceState.IWriter[])[] =
      ordered
        .filter(
          (
            w: IAutoMovieMotionHumanPerformanceState.IWriter,
            i: number,
          ): boolean =>
            ordered.findIndex(
              (other: IAutoMovieMotionHumanPerformanceState.IWriter): boolean =>
                other.leader === w.leader,
            ) === i,
        )
        .map(
          (
            first: IAutoMovieMotionHumanPerformanceState.IWriter,
          ): readonly IAutoMovieMotionHumanPerformanceState.IWriter[] =>
            ordered.filter(
              (w: IAutoMovieMotionHumanPerformanceState.IWriter): boolean =>
                w.leader === first.leader,
            ),
        );
    return (t: number): Record<string, number> => {
      const out: Record<string, number> = {};
      for (const degree of degrees)
        for (let i: number = degree.length - 1; i >= 0; --i) {
          const w: IAutoMovieMotionHumanPerformanceState.IWriter = degree[i]!;
          if (w.from > t) continue;
          out[w.articulation] = w.travel(Math.min(t, w.to));
          break;
        }
      return out;
    };
  }

  /*
   * A named point of a prop in the prop's own frame at a film second: where its
   * posed contact is when something has moved the prop's parts, its rest place
   * otherwise.
   * Parameter self: The performance.
   * Parameter prop: The prop.
   * Parameter id: The point's name.
   * Returns: The reader at a film second of the point and its outward normal in
   * the prop's frame, or undefined when the prop has no such point.
   */
  export function preparePoint(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
    id: string,
  ): (t: number) => IPointResult | undefined {
    const rest = prop.points[id];
    if (rest === undefined) return (): undefined => undefined;
    const driven: (t: number) => IAutoMovieMotionHumanProp.IPosed | undefined =
      prepareDriven(self, prop);
    return (t: number): IPointResult | undefined => {
      const posed: IAutoMovieMotionHumanProp.IPosed | undefined = driven(t);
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
    };
  }

  /*
   * A prop posed at its state at a film second.
   * Parameter self: The performance.
   * Parameter prop: The prop, which articulates.
   * Returns: The reader of the posed contacts and colliders.
   */
  export function preparePose(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
  ): (t: number) => IAutoMovieMotionHumanProp.IPosed {
    const state: (t: number) => Record<string, number> = prepareState(
      self,
      prop,
    );
    return (t: number): IAutoMovieMotionHumanProp.IPosed =>
      prop.articulate!(state(t));
  }

  /*
   * A prop posed at its state at a film second when something moves its
   * articulation, undefined otherwise. A read takes the writers once, which
   * matters while the schedule is placed and each taking collects them.
   * Parameter self: The performance.
   * Parameter prop: The prop.
   * Returns: The reader of the posed contacts and colliders, or of undefined for
   * a prop no writer moves or one without articulation.
   */
  export function prepareDriven(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
  ): (t: number) => IAutoMovieMotionHumanProp.IPosed | undefined {
    if (prop.articulate === undefined) return (): undefined => undefined;
    const writers: () => readonly IAutoMovieMotionHumanPerformanceState.IWriter[] =
      prepareWriters(self, prop);
    return (t: number): IAutoMovieMotionHumanProp.IPosed | undefined => {
      const moving: readonly IAutoMovieMotionHumanPerformanceState.IWriter[] =
        writers();
      return moving.length === 0
        ? undefined
        : prop.articulate!(prepareTravel(moving)(t));
    };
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
    for (const { prop } of self.props) {
      const all: readonly IAutoMovieMotionHumanPerformanceState.IWriter[] =
        prepareWriters(self, prop)();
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
      // The writers collected above are the state's own.
      const travel: (t: number) => Record<string, number> = prepareTravel(all);
      for (const w of driven)
        for (const t of [w.from, w.to])
          try {
            prop.articulate(travel(t));
          } catch (error) {
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              performer: w.source!.subject,
              act: w.source!.name,
              axis: "drives",
              value: w.travel(t),
              reason: `${w.source!.name} drives ${prop.subject}'s ${w.articulation} to ${w.travel(t).toFixed(3)} at ${t.toFixed(2)} s, which the prop refuses: ${(error as Error).message}`,
              fix: `drive ${w.articulation} within its range`,
            });
          }
    }
  }
}

/*
 * The record of `IPointResult`'s site.
 */
type IPointResult = { point: IAutoMovieVector3; normal: IAutoMovieVector3 };
