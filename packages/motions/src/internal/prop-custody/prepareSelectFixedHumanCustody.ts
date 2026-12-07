import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanCustody } from "./IHumanCustody";
import type { ReadHumanCustody as Read } from "./ReadHumanCustody";
import { beginHumanCustodySelection as initial } from "./beginHumanCustodySelection";
import { carrySelectedHumanCustodyGrip as carry } from "./carrySelectedHumanCustodyGrip";
import { humanCustodyTakesOpening as takesOpening } from "./humanCustodyTakesOpening";
import type { IGripEnd } from "./prepare-select-fixed-human-custody/IGripEnd";
import { prepareSelectHumanCustody } from "./prepareSelectHumanCustody";

/**
 * Index the times of a prop's settled grip list for repeated reads.
 *
 * Starts are ordered by film time. An end strictly before the sample therefore
 * also has an earlier start. Among those ends, the last grip in film order
 * wins ties. A prefix maximum of the ends skips grips that have all let go;
 * the remaining candidates are folded in film order even when they overlap.
 */
export function prepareSelectFixedHumanCustody(grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[]): Read {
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
      const grip: IAutoMovieMotionHumanPerformanceState.IGrip = grips[i]!;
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
