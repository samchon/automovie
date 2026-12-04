import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanObject } from "../AutoMovieMotionHumanObject";
import {
  readHumanPerformanceInstant,
} from "../../internal/performance-layers/readHumanPerformanceInstant";
import {
  findHumanProp,
} from "../../internal/action-placement";
import { prepareReadPreparedScalar } from "./prepareReadPreparedScalar";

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
   * Collect a prop's writers from the placed actions and its tracks
   * as they stand during placement.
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
            segment.offset + drive.travel.times[0]!,
          );
          const end: number = Math.min(
            segment.end,
            segment.offset + drive.travel.times.at(-1)!,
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
            start: start,
            end: end,
            travel: (t: number): number => travel(t - segment.offset),
            source: { ...segment, subject: person.performer.subject },
          });
        }
    for (const track of prop.tracks ?? []) {
      const start: number = readHumanPerformanceInstant(self, track.start);
      out.push({
        articulation: track.articulation,
        leader:
          AutoMovieEngineAffordanceArticulation.leader(
            prop.affordances ?? [],
            track.articulation,
          ) ?? track.articulation,
        start: start,
        end: start + (track.duration ?? Infinity),
        travel: (t: number): number => track.travel(t - start),
      });
    }
    out.sort(
      (
        a: IAutoMovieMotionHumanPerformanceState.IWriter,
        b: IAutoMovieMotionHumanPerformanceState.IWriter,
      ): number => a.start - b.start,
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
    const travel: IAutoMovieMotionHumanPerformanceState.IPropState["travel"] =
      prepareActiveTravel(self, prop);
    return (t: number): Record<string, number> => travel(t) ?? {};
  }

  /* Bind a prop's articulation reader across placement and settlement. */
  export function prepareActiveTravel(
    self: IAutoMovieMotionHumanPerformanceState,
    prop: IAutoMovieMotionHumanProp,
  ): IAutoMovieMotionHumanPerformanceState.IPropState["travel"] {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, prop.subject);
    return state === undefined
      ? (): undefined => undefined
      : (t: number): Record<string, number> | undefined => state.travel(t);
  }

  /*
   * The travel a prop's writers in film order give at a film second
   * (prepareState): each independent degree in its latest begun writer's
   * coordinate, read within that writer's window and held at its end.
   * Parameter ordered: The writers of the moment, by their start.
   * Parameter t: Film seconds.
   * Returns: Travel by articulation id.
   */
  export function provisionalTravel(
    ordered: readonly IAutoMovieMotionHumanPerformanceState.IWriter[],
    t: number,
  ): Record<string, number> | undefined {
    if (ordered.length === 0) return undefined;
    const out: Record<string, number> = {};
    const ahead: number = ordered.findIndex(
      (w: IAutoMovieMotionHumanPerformanceState.IWriter): boolean => w.start > t,
    );
    const begun: readonly IAutoMovieMotionHumanPerformanceState.IWriter[] =
      ahead === -1 ? ordered : ordered.slice(0, ahead);
    begun.forEach(
      (
        first: IAutoMovieMotionHumanPerformanceState.IWriter,
        i: number,
      ): void => {
        function drives(
          w: IAutoMovieMotionHumanPerformanceState.IWriter,
        ): boolean {
          return w.leader === first.leader;
        }
        if (begun.findIndex(drives) !== i) return;
        const w: IAutoMovieMotionHumanPerformanceState.IWriter =
          [...begun].reverse().find(drives)!;
        out[w.articulation] = w.travel(Math.min(t, w.end));
      },
    );
    return out;
  }

  /*
   * A named point of a prop in the prop's own frame at a film second: where its
   * posed contact is when something has moved the prop's parts, its rest place
   * otherwise.
   * Parameter prop: The prop.
   * Parameter id: The point's name.
   * Returns: The rest point and its optional articulated reader, or undefined
   * when the prop declares no such point.
   */
  export function preparePoint(
    prop: IAutoMovieMotionHumanProp,
    id: string,
  ): IPoint | undefined {
    const rest: IPointResult | undefined = prop.points[id];
    if (rest === undefined) return undefined;
    if (prop.articulate === undefined) return { rest, articulated: undefined };
    const read: ISite["articulated"] = prepareAffordance(prop, id).articulated;
    const articulated: IPoint["articulated"] =
      read === undefined
        ? undefined
        : (travel): IPointResult => {
            const found: IAutoMovieAffordance | undefined = read(travel);
            if (found === undefined) return rest;
            return {
              point: found.frame.translation,
              normal: AutoMovieEngineQuaternion.rotateVector(
                found.frame.rotation,
                { x: 0, y: 1, z: 0 },
              ),
            };
          };
    return { rest, articulated };
  }

  /* The same named affordance on the rest, externally posed and driven prop. */
  export function prepareAffordance(
    prop: IAutoMovieMotionHumanProp,
    id: string,
  ): ISite {
    const index: number = prop.affordances?.findIndex(
      (site: IAutoMovieAffordance): boolean => site.id === id,
    ) ?? -1;
    const rest: IAutoMovieAffordance | undefined = prop.affordances?.[index];
    const articulate: IAutoMovieMotionHumanProp["articulate"] = prop.articulate;
    const ordered: boolean =
      articulate?.site !== undefined && prop.articulateSite === undefined;
    function posed(
      affordances: readonly IAutoMovieAffordance[],
    ): IAutoMovieAffordance | undefined {
      const indexed: IAutoMovieAffordance | undefined = ordered
        ? affordances[index]
        : undefined;
      return indexed?.id === id
        ? indexed
        : affordances.find(
            (site: IAutoMovieAffordance): boolean => site.id === id,
          );
    }
    if (articulate === undefined)
      return { rest, posed, articulated: undefined };
    const narrow: IAutoMovieMotionHumanProp["articulateSite"] =
      AutoMovieMotionHumanObject.articulateSite(prop);
    return {
      rest,
      posed,
      articulated: (travel): IAutoMovieAffordance | undefined => {
        const projected: IAutoMovieAffordance | undefined = narrow?.call(
          prop,
          id,
          travel,
        );
        return projected ?? posed(articulate.call(prop, travel).affordances);
      },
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
    const travel: IAutoMovieMotionHumanPerformanceState.IPropState["travel"] =
      prepareActiveTravel(self, prop);
    return (t: number): IAutoMovieMotionHumanProp.IPosed | undefined => {
      const state: Record<string, number> | undefined = travel(t);
      return state === undefined ? undefined : prop.articulate!(state);
    };
  }

  /*
   * Admit the placed performance's drives: two drives of one independent degree
   * of freedom of one prop that overlap in time are refused, naming both
   * actions, and a drive whose travel leaves its articulation's range is
   * refused where the prop poses it, with the action and the second.
   * Parameter self: The placed performance.
   * Returns: An installer for the admitted writers and their time readers.
   * A `cut` refusal for overlapping drives; a
   * `parameter` refusal for a travel out of range.
   */
  export function prepareSettlement(
    self: IAutoMovieMotionHumanPerformanceState,
  ): () => void {
    const settled: ISettlement[] = [];
    for (const state of self.props) {
      const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
      const all: readonly IWriter[] = state.writers();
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
          if (b.start >= a.end) break;
          if (a.leader !== b.leader) continue;
          throw new AutoMovieMotionHumanRefusal({
            kind: "cut",
            performer: b.source!.subject,
            act: b.source!.name,
            axis: "drives",
            value: `${prop.subject}.${a.leader}`,
            feasible: {
              kind: "range",
              minimum: Math.ceil(a.end * 1000) / 1000,
              maximum: null,
              unit: "s",
            },
            reason: `${a.source!.subject}'s ${a.source!.name} drives ${prop.subject}'s ${a.articulation} from ${a.start.toFixed(2)} s to ${a.end.toFixed(2)} s, and ${b.source!.subject}'s ${b.source!.name} drives it from ${b.start.toFixed(2)} s, while the first still does`,
            fix: `start ${b.source!.name} after ${a.source!.name} lets go of ${a.articulation}`,
          });
        }
      const travel: IAutoMovieMotionHumanPerformanceState.IPropState["travel"] =
        prepareTravel(all);
      settled.push({ state, all, travel });
      if (prop.articulate === undefined) continue;
      for (const w of driven)
        for (const t of [w.start, w.end])
          try {
            // The writers collected above are the state's own.
            prop.articulate(travel(t)!);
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
    return (): void => {
      for (const { state, all, travel } of settled) {
        state.writers = (): readonly IWriter[] => all;
        state.travel = travel;
      }
    };
  }

  /* Prepare the latest begun writer of each degree, in first-writer order. */
  function prepareTravel(
    ordered: readonly IWriter[],
  ): IAutoMovieMotionHumanPerformanceState.IPropState["travel"] {
    if (ordered.length === 0) return (): undefined => undefined;
    const histories: IWriter[][] = [];
    for (const writer of ordered) {
      const same: IWriter[] | undefined = histories.find(
        (history: readonly IWriter[]): boolean =>
          history[0]!.leader === writer.leader,
      );
      if (same === undefined) histories.push([writer]);
      else same.push(writer);
    }
    const read: readonly ((t: number) => IWriter | undefined)[] = histories.map(
      (history: readonly IWriter[]): ((t: number) => IWriter | undefined) => {
        const after: (t: number) => number =
          AutoMovieEngineKeyframeSearch.prepareFirstAfter(
            history.length,
            (i: number): number => history[i]!.start,
          );
        return (t: number): IWriter | undefined => history[after(t) - 1];
      },
    );
    return (t: number): Record<string, number> => {
      const out: Record<string, number> = {};
      for (const latest of read) {
        const writer: IWriter | undefined = latest(t);
        if (writer === undefined) break;
        out[writer.articulation] = writer.travel(Math.min(t, writer.end));
      }
      return out;
    };
  }
}

/*
 * The record of `IPointResult`'s site.
 */
type IPointResult = { point: IAutoMovieVector3; normal: IAutoMovieVector3 };

/* An independently driven articulation writer on the film clock. */
type IWriter = IAutoMovieMotionHumanPerformanceState.IWriter;

/* The writer state admitted for one prop. */
interface ISettlement {
  state: IAutoMovieMotionHumanPerformanceState.IPropState;
  all: readonly IWriter[];
  travel: IAutoMovieMotionHumanPerformanceState.IPropState["travel"];
}

/* A declared point and its optional articulation reader. */
interface IPoint {
  rest: IPointResult;
  articulated: ((travel: Readonly<Record<string, number>>) => IPointResult) | undefined;
}

/* A named affordance on a prop's material. */
interface ISite {
  rest: IAutoMovieAffordance | undefined;
  posed: (affordances: readonly IAutoMovieAffordance[]) => IAutoMovieAffordance | undefined;
  articulated: ((travel: Readonly<Record<string, number>>) => IAutoMovieAffordance | undefined) | undefined;
}
