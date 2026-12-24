import type { IAutoMovieStagedMotion } from "@automovie/interface";

import { mandatoryTimes } from "./mandatoryTimes";

/**
 * List the seconds from the start of a staged motion to `duration` in which anything of it may
 * turn: its declared moments, and every beginning and end of a relation.
 */
export function stagedTimes(
  { instants, relations }: IAutoMovieStagedMotion,
  duration: number,
  more: readonly number[] = [],
): number[] {
  return mandatoryTimes(duration, [
    ...instants.flatMap(({ second }): number[] => (second === null ? [] : [second])),
    ...relations.flatMap(({ interval }): number[] => [interval.start, interval.end]),
    ...more,
  ]);
}
