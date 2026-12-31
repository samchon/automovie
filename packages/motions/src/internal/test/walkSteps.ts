import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionWalk } from "../../templates/locomotion/walking/AutoMovieMotionWalk";

/** Footfalls of a walk over a floor as an author of a case lays them out. */
export namespace walkSteps {
  /** A footfall whose times an author states outright, so that a case can count its own seconds. Whoever walks the way states when each foot leaves again. */
  export interface IStep extends Omit<AutoMovieMotionWalk.IStep, "seconds" | "until" | "waits"> {
    readonly seconds?: number;
    readonly waits?: number;
  }

  /** The times of a walk that a case states outright. */
  export interface ITimes {
    readonly steps: readonly IStep[];
    readonly seconds: number;
    readonly still?: number;
    readonly loads?: number;
    readonly shared?: number;
  }

  /** One leg of a way over the floor, with its stated count of steps. */
  export interface ILeg extends AutoMovieMotionWalk.IPlace {
    /**
     * Number of steps along this leg from the corner before it.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly steps: number;

    /**
     * Steps on the spot to turn into this leg before setting out on it. 0 when absent.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly turns?: number;
  }

  /** A way over the floor. */
  export interface IWay {
    /** Legs in order behind the begin. */
    readonly legs: readonly [ILeg, ...ILeg[]];

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieBodySide;

    /** Degrees to which the person faces when a leg states no `turn`. Previous heading (0 at the begin) when absent. */
    readonly faces?: number;

    /** Turn on the spot at the end: degrees to face and number of turning steps. Absent, none. */
    readonly ends?: { readonly degrees: number; readonly steps: number };

    /** Whether the second foot closes up to the first one each time, as in a way to the side. */
    readonly closes?: boolean;
  }

  /** Seconds in which the weight leaves the first foot, share of a step for which both feet bear and seconds of standing before, of a case that states none. Chosen, not measured. */
  export const LOAD: number = 0.35;
  export const SHARED: number = 0.22;
  export const STILL: number = 0.3;

  /** Seconds from the begin to the last landing. Report intermediate landings only when needed. */
  export function lasts({ steps, seconds, still = STILL, loads = LOAD, shared = SHARED }: ITimes, landed?: (before: number, second: number) => void): number {
    let second = still;
    landed?.(0, second);
    steps.forEach(({ seconds: own = seconds, waits = 0 }, index) => {
      second = second + waits + (index === 0 ? loads + (1 - shared) * own : own);
      landed?.(index + 1, second);
    });
    return second;
  }

  /** Where the hips are at the end: over the middle of both feet. */
  export function ends(steps: readonly IStep[]): Required<AutoMovieMotionWalk.IPlace> {
    const { side, ...last } = steps.at(-1)!;
    const other: AutoMovieMotionWalk.IPlace = [...steps].reverse().find((step) => step.side !== side) ?? {};
    const mean = (of: keyof AutoMovieMotionWalk.IPlace): number => ((last[of] ?? 0) + (other[of] ?? 0)) / 2;
    return { x: mean("x"), y: mean("y"), z: mean("z"), turn: mean("turn") };
  }

  /** Further steps, counted from where the first ones ended and along the same axes. The feet go on in turn. */
  export function then(steps: readonly IStep[], more: readonly IStep[]): readonly IStep[] {
    const { x = 0, y = 0, z = 0, turn = 0, side } = steps.at(-1)!;
    return [...steps, ...more.map((step, index): IStep => ({
      ...step, x: x + (step.x ?? 0), y: y + (step.y ?? 0), z: z + (step.z ?? 0), turn: turn + (step.turn ?? 0), side: (index % 2 === 0) === (side === "left") ? "right" : "left",
    }))];
  }

  /** Even steps along stated legs, with stated steps on the spot at corners or at the end. */
  export function along({ legs, first = "right", faces, ends: endTurn, closes = false }: IWay): readonly IStep[] {
    let here: Required<Omit<AutoMovieMotionWalk.IPlace, "y">> = { x: 0, z: 0, turn: 0 };
    const all: Required<Omit<AutoMovieMotionWalk.IPlace, "y">>[] = [];
    for (let legIndex = 0; legIndex < legs.length; ++legIndex) {
      const { x = 0, z = 0, turn, steps: count, turns: spot = 0 } = legs[legIndex]!;
      const heading: number = turn ?? faces ?? here.turn;
      if (spot > 0) {
        if (legIndex > 0 && !closes) all.push(here);
        all.push(...onTheSpot(here, heading, spot));
      }
      const places = Array.from({ length: count }, (_, index) => {
        const share: number = (index + 1) / count;
        return { x: here.x + (x - here.x) * share, z: here.z + (z - here.z) * share, turn: heading };
      });
      all.push(...(closes ? places.flatMap((place) => [place, place]) : places));
      here = places.at(-1)!;
    }
    if (!closes) all.push(here);
    if (endTurn !== undefined) all.push(...onTheSpot(here, endTurn.degrees, endTurn.steps));
    // Turns go on from each other without a jump of a whole one.
    let turned = 0;
    return all.map(({ turn, ...place }, index) => {
      turned += normal(turn - turned);
      return { ...place, turn: turned, side: (index % 2 === 0) === (first === "left") ? "left" : "right" };
    });
  }

  /** Stated steps on the spot through `degrees`, and one that closes. */
  export function turns(degrees: number, count: number, first: AutoMovieBodySide = degrees < 0 ? "right" : "left"): readonly IStep[] {
    if (count <= 0) return [];
    const each = Array.from({ length: count }, (_, index) => ({ x: 0, z: 0, turn: (degrees * (index + 1)) / count }));
    return [...each, each.at(-1)!].map((place, index) => ({ ...place, side: (index % 2 === 0) === (first === "left") ? "left" : "right" }));
  }

  function onTheSpot(place: Required<Omit<AutoMovieMotionWalk.IPlace, "y">>, turn: number, count: number): readonly Required<Omit<AutoMovieMotionWalk.IPlace, "y">>[] {
    if (count <= 0) return [];
    const whole: number = normal(turn - place.turn);
    const each = Array.from({ length: count }, (_, index) => ({ ...place, turn: place.turn + (whole * (index + 1)) / count }));
    return [...each, each.at(-1)!];
  }
}

/** The same turn in (-180, 180], degrees. */
function normal(degrees: number): number {
  const wrapped: number = (((degrees + 180) % 360) + 360) % 360 - 180;
  return wrapped === -180 ? 180 : wrapped;
}
