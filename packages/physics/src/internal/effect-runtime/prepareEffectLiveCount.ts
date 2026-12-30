import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySortedSearchOperations,
} from "@automovie/geometry";

import type { prepareEffectParticleState } from "./prepareEffectParticleState";

/**
 * Count already emitted particles in an index interval, without drawing them.
 * A seek can enter either end of a run, so keep the original order as well
 * as the ordered ends used when the entire run is in the omitted tail.
 */
export function prepareEffectLiveCount(
  { birth, duration }: Pick<ReturnType<typeof prepareEffectParticleState>, "birth" | "duration">,
  capacity: number,
): (first: number, stop: number, time: number) => number {
  const runs = new Map<number, { ends: Float64Array; known: Uint8Array; ordered?: Float64Array }>();
  return (first, stop, time): number => {
    let live: number = 0;
    while (first < stop) {
      const base: number = first - first % LENGTH;
      const end: number = Math.min(stop, base + LENGTH);
      let run = runs.get(base);
      // Across zero the sum of a negative birth and a positive age can
      // cancel. Compare on the original age clock there, and outside the
      // retained storage budget.
      if (!run && (runs.size * LENGTH >= capacity || birth(base) < 0)) {
        for (; first < end; ++first)
          if (Math.max(0, time - birth(first)) < duration(first)) ++live;
        continue;
      }
      if (!run) {
        run = { ends: new Float64Array(LENGTH), known: new Uint8Array(LENGTH) };
        runs.set(base, run);
      }
      const whole: boolean = first === base && end - base === LENGTH;
      if (!whole || !run.ordered)
        for (let i: number = first; i < end; ++i) {
          const slot: number = i - base;
          let until: number = run.ends[slot]!;
          if (run.known[slot] === 0) {
            until = firstExpired(birth(i), duration(i));
            run.ends[slot] = until;
            run.known[slot] = 1;
          }
          if (!whole && time < until) ++live;
        }
      if (whole) {
        run.ordered ??= run.ends.slice().sort();
        live += LENGTH - AutoMovieGeometrySortedSearchOperations.searchSorted(
          run.ordered, time, "right",
        );
      }
      first = end;
    }
    return live;
  };
}

/** Same granularity as the sparse state reader. */
const LENGTH: number = 64;

/**
 * First binary64 second whose rounded age reaches the limit. For nonnegative
 * births the sum has at least the spacing of the age. Check the neighbouring
 * second against the very subtraction made by the particle reader.
 */
function firstExpired(birth: number, duration: number): number {
  if (duration === 0) return -Infinity;
  if (birth === 0 || duration === Infinity) return duration;
  const end: number = birth + duration;
  if (end === Infinity)
    return Number.MAX_VALUE - birth >= duration ? Number.MAX_VALUE : Infinity;
  if (end - birth < duration)
    return end === Number.MAX_VALUE ? Infinity : AutoMovieGeometryMath.adjacentFloat64(end, true);
  const previous: number = AutoMovieGeometryMath.adjacentFloat64(end, false);
  return previous - birth >= duration ? previous : end;
}
