import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IHumanStrokeAt } from "./IHumanStrokeAt";
import type { IHumanStrokeClock } from "./IHumanStrokeClock";
import { prepareHumanStrokeSwing } from "./prepareHumanStrokeSwing";

/**
 * Where a second falls on the clock: the first cycle's start before the
 * window, the last cycle's end after it.
 * Parameter clock: The clock.
 * Returns: The reader of the cycle's amplitude, the ratio of it and the swing
 * there, from the second.
 */
export function prepareHumanStrokeAt(
  clock: IHumanStrokeClock,
): (t: number) => IHumanStrokeAt {
  const cycles: readonly ICycle[] = clock.amplitudes.map(
    (amplitude: number, cycle: number): ICycle => ({
      amplitude,
      start: clock.bounds[cycle]!,
      span: clock.bounds[cycle + 1]! - clock.bounds[cycle]!,
    }),
  );
  const last: number = cycles.length - 1;
  const start: number = clock.bounds[0]!;
  const end: number = clock.bounds[last + 1]!;
  const before: IHumanStrokeAt = {
    amplitude: clock.amplitudes[0]!,
    ratio: 0,
    swing: 0,
  };
  const after: IHumanStrokeAt = {
    amplitude: clock.amplitudes[last]!,
    ratio: 1,
    swing: 0,
  };
  // The first cycle whose end is after the second.
  const search: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      cycles.length,
      (cycle: number): number => clock.bounds[cycle + 1]!,
    );
  const swing: (ratio: number) => number = prepareHumanStrokeSwing();
  return (t: number): IHumanStrokeAt => {
    if (t <= start) return before;
    if (t >= end) return after;
    const cycle: ICycle = cycles[search(t)]!;
    const ratio: number = (t - cycle.start) / cycle.span;
    return {
      amplitude: cycle.amplitude,
      ratio,
      swing: cycle.amplitude * swing(ratio),
    };
  };
}

/**
 * A cycle of the clock: its amplitude, its start and its length, seconds.
 */
interface ICycle {
  amplitude: number;
  start: number;
  span: number;
}
