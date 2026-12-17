import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * Keep the schedule entry with the person's segment it placed, by the entry's
 * walk-order index, so a layer reading that segment uses the entry's exact
 * event seconds and cut.
 */
export function recordPlacedHumanActionEvents(
  self: Pick<IHumanPerformanceState, "placements">,
  person: IAutoMovieMotionHumanSegment.IPerson,
  entry: IAutoMovieScheduleEntry,
): void {
  for (let index: number = person.segments.length - 1; index >= 0; --index) {
    const segment: IAutoMovieMotionHumanSegment = person.segments[index]!;
    if (segment.entry !== entry.index) continue;
    self.placements[entry.index] =
      { entry, motion: segment.motion, start: segment.offset };
    return;
  }
}
