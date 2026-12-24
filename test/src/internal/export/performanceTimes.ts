import type { IAutoMoviePerformanceReader } from "@automovie/interface";

import { mandatoryTimes } from "./mandatoryTimes";

/**
 * List the seconds in which anything of a performance may turn: the ends of its
 * actions, their events, and every beginning and end of a contact or of a hold.
 */
export function performanceTimes(
  performance: IAutoMoviePerformanceReader,
): number[] {
  return mandatoryTimes(performance.interval.end, [
    ...performance.actions.flatMap(({ entry, interval, events }): number[] => [
      entry, interval.start, interval.end, ...events.map((
        { filmSecond },
      ): number => filmSecond),
    ]),
    ...performance.contacts.flatMap(({ start, end }): number[] => [start, end]),
    ...performance.custody.flatMap(({ interval }): number[] => [interval.start, interval.end]),
  ]);
}
