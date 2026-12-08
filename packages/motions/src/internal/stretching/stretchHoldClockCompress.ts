import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
} from "@automovie/interface";

import { motionClock } from "../phase-clock/motionClock";
import type { IStretchHoldClockCompressed } from "./IStretchHoldClockCompressed";

/**
 * Collapse the whole grid intervals of a stretch's hold onto its first one:
 * the grid cells straddling `reachEnd` and `release` are kept, every second
 * from the first whole grid second inside the hold to the last reads that
 * first one, and every second after reads the collapsed length earlier.
 * Parameter clock: The stretch's clock.
 * Parameter step: The grid's spacing, seconds.
 * Returns: The collapse, or none when no whole grid interval lies inside the
 * hold.
 */
export function stretchHoldClockCompress(
  clock: IAutoMovieMotionClock,
  step: number,
): IStretchHoldClockCompressed | undefined {
  const from: number = Math.ceil(clock.time("reachEnd") / step);
  const to: number = Math.floor(clock.time("release") / step);
  if (from >= to) return undefined;
  const start: number = from * step;
  const end: number = to * step;
  const removed: number = (to - from) * step;
  function collapse(t: number): number {
    return t <= start ? t : t <= end ? start : t - removed;
  }
  return {
    start,
    end,
    collapse,
    clock: motionClock(
      collapse(clock.end),
      clock.instants.map(
        (
          instant: IAutoMovieMotionClockInstant,
        ): IAutoMovieMotionClockInstant => ({
          name: instant.name,
          time: collapse(instant.time),
        }),
      ),
    ),
  };
}
