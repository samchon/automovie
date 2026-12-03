import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanCustody } from "./IHumanCustody";

/*
 * Select a prop's displayed grip, second hand, rest and flight cutoff at a film
 * second once from its sorted grip spans (`HumanPerformanceHold`): the latest
 * grip still holding carries it, a performer's other hand on a prop that
 * performer already holds steadies it, and with none holding, the one released
 * last left it.
 * Parameter grips: The prop's grip spans, sorted.
 * Returns: Of a film second, and whether a socket grip closing exactly at it
 * takes the prop, as a supplied pose used for aiming may, and whether a hand
 * closing exactly at it does, as one that ends a flight does, the carriers and
 * the last closure before the second.
 */
export function prepareSelectHumanCustody(grips: readonly Grip[]): Read {
  return (
    t: number,
    takeSocket: boolean,
    takeHand?: boolean,
  ): IHumanCustody => selectHumanCustody(grips, t, takeSocket, takeHand);
}

/** Select custody from grips still supplied by the placement schedule. */
export function selectHumanCustody(
  grips: readonly Grip[],
  t: number,
  takeSocket: boolean,
  takeHand: boolean = false,
): IHumanCustody {
  const has: IHumanCustody = initial(grips, -Infinity, -1);
  for (const [i, grip] of grips.entries()) {
    const start: number = grip.start;
    if (start > t || (start === t && !takesOpening(grip, takeSocket, takeHand)))
      continue;
    if (start < t) has.since = Math.max(has.since, start);
    if (t <= grip.end) carry(has, grip, i);
    else if (has.released === undefined || grip.end >= has.released.end) {
      has.released = grip;
      has.places.released = i;
    }
  }
  return has;
}

/**
 * Index the times of a prop's settled grip list for repeated reads.
 *
 * Starts are ordered by film time. An end strictly before the sample therefore
 * also has an earlier start. Among those ends, the last grip in film order
 * wins ties. A prefix maximum of the ends skips grips that have all let go;
 * the remaining candidates are folded in film order even when they overlap.
 */
export function prepareSelectFixedHumanCustody(grips: readonly Grip[]): Read {
  if (grips.length < 2) return prepareSelectHumanCustody(grips);
  const starts: number[] = [];
  const lastEnds: number[] = [];
  const releases: IGripEnd[] = [];
  let start: number = -Infinity;
  let end: number = -Infinity;
  for (const [place, grip] of grips.entries()) {
    const { start: opening, end: closing } = grip;
    if (opening < start || closing < opening)
      return prepareSelectHumanCustody(grips);
    // Match the scan's latest start, including a signed zero shared by spans.
    start = Math.max(start, opening);
    end = Math.max(end, closing);
    starts.push(start);
    lastEnds.push(end);
    releases.push({ time: closing, place });
  }
  releases.sort((a, b): number => a.time - b.time || a.place - b.place);
  const firstOpening: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      starts.length,
      (i): number => starts[i]!,
    );
  const firstFuture: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      starts.length,
      (i): number => starts[i]!,
    );
  const firstHolding: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      lastEnds.length,
      (i): number => lastEnds[i]!,
    );
  const firstUnreleased: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      releases.length,
      (i): number => releases[i]!.time,
    );
  return (
    t: number,
    takeSocket: boolean,
    takeHand: boolean = false,
  ): IHumanCustody => {
    const opening: number = firstOpening(t);
    const since: number = starts[opening - 1] ?? -Infinity;
    const released: number = releases[firstUnreleased(t) - 1]?.place ?? -1;
    const has: IHumanCustody = initial(grips, since, released);
    const future: number = starts[opening] === t ? firstFuture(t) : opening;
    for (let i: number = firstHolding(t); i < future; ++i) {
      const grip: Grip = grips[i]!;
      // An ending grip still holds at its endpoint, including a paired release.
      if (
        t <= grip.end &&
        (i < opening || takesOpening(grip, takeSocket, takeHand))
      )
        carry(has, grip, i);
    }
    return has;
  };
}

/** The world frame at closure usually still comes from the previous carrier. */
function takesOpening(
  grip: Grip,
  takeSocket: boolean,
  takeHand: boolean,
): boolean {
  return (
    grip.bone !== undefined || (grip.mount === undefined ? takeHand : takeSocket)
  );
}

/** Begin a selection with its release and flight cutoff. */
function initial(
  grips: readonly Grip[],
  since: number,
  released: number,
): IHumanCustody {
  return {
    active: undefined,
    steady: undefined,
    released: grips[released],
    since,
    places: { active: -1, steady: -1, released },
  };
}

/** A second hand steadies the active holder. A new grip can take it over. */
function carry(has: IHumanCustody, grip: Grip, place: number): void {
  const { active, places } = has;
  if (
    active !== undefined &&
    active.bone === undefined &&
    active.mount === undefined &&
    grip.bone === undefined &&
    grip.mount === undefined &&
    active.subject === grip.subject &&
    active.side !== grip.side
  ) {
    has.steady = grip;
    places.steady = place;
  } else {
    has.active = grip;
    has.steady = undefined;
    places.active = place;
    places.steady = -1;
  }
}

type Grip = IAutoMovieMotionHumanPerformanceState.IGrip;
type Read = (t: number, takeSocket: boolean, takeHand?: boolean) => IHumanCustody;

interface IGripEnd {
  time: number;
  place: number;
}
