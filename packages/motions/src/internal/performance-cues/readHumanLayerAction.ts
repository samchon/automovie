import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanActionEventPlacement } from "./IHumanActionEventPlacement";
import { readPlayedHumanActionEvents } from "./readPlayedHumanActionEvents";

/**
 * What a layer reads of the action it runs over: its realized interval and
 * the events it plays there.
 *
 * The placement recorded for the segment's schedule entry applies only while
 * the segment keeps the plan and clock that entry placed.
 */
export function readHumanLayerAction(
  segment: IAutoMovieMotionHumanSegment,
  placements: Readonly<IHumanPerformanceState["placements"]>,
): IAutoMovieMotionHumanLayer.IAction {
  const record: IHumanActionEventPlacement | undefined = placements[segment.entry];
  const entry: IAutoMovieScheduleEntry | undefined =
    record !== undefined &&
    record.motion === segment.motion &&
    record.start === segment.offset &&
    record.entry.subject === segment.context.subject &&
    record.entry.start === segment.entryTime
      ? record.entry
      : undefined;
  // Explicit cuts come from the schedule. A later action can shorten the
  // live carrier after its schedule entry was recorded.
  const end: number =
    entry === undefined ? segment.end : Math.min(segment.end, entry.end);
  return {
    name: segment.name,
    family: segment.motion.family ?? segment.name,
    start: segment.entryTime,
    end: end,
    events: readPlayedHumanActionEvents(segment, end, entry?.events),
    contacts: segment.motion.contacts,
  };
}
