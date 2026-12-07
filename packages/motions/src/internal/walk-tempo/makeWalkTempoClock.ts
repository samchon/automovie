import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkTempoClock } from "./IWalkTempoClock";
import type { IWalkTempoClockEnd as IMakeClockEnd } from "./IWalkTempoClockEnd";
import type { IWalkTempoClockStep as IMakeClockStepsItem } from "./IWalkTempoClockStep";
import type { IWalkTempoStrike } from "./IWalkTempoStrike";
import { invertWalkTempoStep as invertStep } from "./invertWalkTempoStep";
import { walkTempoStepProgress as stepProgress } from "./walkTempoStepProgress";

/**
 * Prepare the monotone two-way clock over a sequence of heel strikes.
 */
export function makeWalkTempoClock(
  struck: readonly IWalkTempoStrike[],
  length: (index: number, planned: number, side: AutoMovieHumanSide) => number,
): IWalkTempoClock | undefined {
  if (struck.length < 2) return undefined;

  // Each step's planned span, its stretched span on the film's clock and the rate's amplitude that covers one in the other: the rate `1 + k sin^2(pi u)` integrates to `1 + k / 2` over a step, so `k = 2 (planned / lasts - 1)`.
  const steps: IMakeClockStepsItem[] = [];
  const first: IWalkTempoStrike = struck[0]!;
  let film: number = first.time;
  let last: IWalkTempoStrike = first;
  for (const [index, strike] of struck.slice(1).entries()) {
    const planned: number = strike.time - last.time;
    const lasts: number = length(index, planned, last.side);
    steps.push({
      plan: last.time,
      film,
      amplitude: 2 * (planned / lasts - 1),
      halfPlan: planned / 2,
      midRate: (2 * planned - lasts) / lasts,
      lasts,
    });
    film += lasts;
    last = strike;
  }
  const start: number = first.time;
  const end: IMakeClockEnd = { plan: last.time, film };

  // The step a second falls in, on either clock: the last one that has begun.
  const begunOnFilm: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      steps.length,
      (index: number): number => steps[index]!.film,
    );
  const begunOnPlan: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      steps.length,
      (index: number): number => steps[index]!.plan,
    );
  function toPlan(t: number): number {
    if (t <= start) return t;
    if (t >= end.film) return end.plan + (t - end.film);
    const step: IMakeClockStepsItem = steps[begunOnFilm(t) - 1]!;
    return (
      step.plan +
      step.lasts *
        stepProgress(step.amplitude, (t - step.film) / step.lasts)
    );
  }

  function toFilm(t: number): number {
    if (t <= start) return t;
    if (t >= end.plan) return end.film + (t - end.plan);
    const step: IMakeClockStepsItem = steps[begunOnPlan(t) - 1]!;
    if (t === step.plan) return step.film;
    const elapsed: number = t - step.plan;
    return step.film + invertStep(step, elapsed);
  }
  return { toPlan, toFilm };
}
