import type { IAutoMovieMotionHumanSegment, IAutoMovieScheduleEntry } from "@automovie/interface";
import { HUMAN_ACTION_PLACEMENT } from "./HUMAN_ACTION_PLACEMENT";
import type { IRecordedHumanActionSegment } from "./IRecordedHumanActionSegment";

/*
 * The events an action actually plays: the planned events that fall within
 * its realized interval, from its entry to its cut or the later action that
 * stopped it. Cue lookups, syncs and layers read played events, so an
 * abandoned event never carries a partner or a layer.
 */
/**
 * Keep the schedule entry with the person's segment it placed, so a layer
 * reading that segment uses the entry's exact event seconds and cut.
 */
export function recordPlacedHumanActionEvents(
  person: IAutoMovieMotionHumanSegment.IPerson,
  entry: IAutoMovieScheduleEntry,
): void {
  for (let index: number = person.segments.length - 1; index >= 0; --index) {
    const segment: IRecordedHumanActionSegment = person.segments[index]!;
    if (segment.entry !== entry.index) continue;
    // A genuine shallow copy keeps the placed clock. String-keyed and JSON
    // projections keep the ordinary segment fields and use the plan clock.
    segment[HUMAN_ACTION_PLACEMENT] = { entry, motion: segment.motion, start: segment.offset };
    return;
  }
}
