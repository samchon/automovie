import type { IAutoMovieMotionHumanLayer, IAutoMovieScheduleEntry } from "@automovie/interface";
import { HUMAN_ACTION_PLACEMENT } from "./HUMAN_ACTION_PLACEMENT";
import type { IHumanActionEventPlacement } from "./IHumanActionEventPlacement";
import type { IRecordedHumanActionSegment } from "./IRecordedHumanActionSegment";
import { readPlayedHumanActionEvents } from "./readPlayedHumanActionEvents";

/**
 * What a layer reads of the action it runs over: its realized interval and
 * the events it plays there.
 */
export function readHumanLayerAction(
  segment: IRecordedHumanActionSegment,
): IAutoMovieMotionHumanLayer.IAction {
  const record: IHumanActionEventPlacement | undefined = segment[HUMAN_ACTION_PLACEMENT];
  const entry: IAutoMovieScheduleEntry | undefined =
    record !== undefined &&
    record.motion === segment.motion &&
    record.start === segment.offset &&
    record.entry.index === segment.entry &&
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
