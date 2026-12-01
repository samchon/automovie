import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

/*
 * The events an action actually plays: the planned events that fall within
 * its realized interval, from its entry to its cut or the later action that
 * stopped it. Cue lookups, syncs and layers read played events, so an
 * abandoned event never carries a partner or a layer.
 */
export namespace HumanPerformanceActionEvents {
  /*
   * Keep the schedule entry with the person's segment it placed, so a layer
   * reading that segment uses the entry's exact event seconds and cut.
   */
  export function record(
    person: IAutoMovieMotionHumanSegment.IPerson,
    entry: IAutoMovieScheduleEntry,
  ): void {
    for (let index: number = person.segments.length - 1; index >= 0; --index) {
      const segment: IRecordedSegment = person.segments[index]!;
      if (segment.entry !== entry.index) continue;
      // A genuine shallow copy keeps the placed clock. String-keyed and JSON
      // projections keep the ordinary segment fields and use the plan clock.
      segment[PLACEMENT] = { entry, motion: segment.motion, start: segment.start };
      return;
    }
  }

  /*
   * The planned events within the segment's entry and `end`, in plan order.
   * Parameter recorded: The schedule entry's events, when known; otherwise
   * the motion's events on the segment's clock.
   */
  export function played(
    segment: IAutoMovieMotionHumanSegment,
    end: number,
    recorded?: readonly IAutoMovieScheduleCue[],
  ): IAutoMovieScheduleCue[] {
    // The event defining a cut plays at the exact boundary.
    const events: IAutoMovieScheduleCue[] = [];
    for (const event of recorded ?? planned(segment)) {
      if (event.seconds >= segment.entryTime && event.seconds <= end)
        events.push({ name: event.name, seconds: event.seconds });
    }
    return events;
  }

  /*
   * The planned occurrence of an event the action does not play: one its plan
   * declares under the asked name and occurrence that falls outside the
   * realized interval, because a cut or a later action stopped it first.
   * Returns: The planned occurrence, or undefined when it is played or the
   * plan never declares it.
   */
  export function abandoned(
    segment: IAutoMovieMotionHumanSegment,
    end: number,
    name: string,
    index: number,
    recorded?: readonly IAutoMovieScheduleCue[],
  ): IAutoMovieScheduleCue | undefined {
    const same: IAutoMovieScheduleCue[] = (recorded ?? planned(segment)).filter(
      (event: IAutoMovieScheduleCue): boolean => event.name === name,
    );
    const kept: number[] = played(segment, end, same).map(
      (event: IAutoMovieScheduleCue): number => event.seconds,
    );
    // The asked index counts played occurrences only. Past them it names the
    // planned occurrences the realized interval left out, in plan order.
    if (index < kept.length) return undefined;
    return same.filter(
      (event: IAutoMovieScheduleCue): boolean => !kept.includes(event.seconds),
    )[index - kept.length];
  }

  /*
   * The refusal reason for a cue on an abandoned event.
   * Parameter of: The action's anchor.
   * Parameter event: The planned occurrence it never plays.
   * Parameter end: The film second the action stopped.
   */
  export function unplayed(
    of: string,
    event: IAutoMovieScheduleCue,
    end: number,
  ): string {
    return `${of} stops at ${end.toFixed(3)} s, before its planned ${event.name} at ${event.seconds.toFixed(3)} s, so that event is never played`;
  }

  /* The repair for a cue on an abandoned event. */
  export const REPLAY: string =
    "cut the action at or after that event, cue one of the events it plays, or author a cue track at the planned second";

  /*
   * What a layer reads of the action it runs over: its realized interval and
   * the events it plays there.
   */
  export function action(
    segment: IRecordedSegment,
  ): IAutoMovieMotionHumanLayer.IAction {
    const record: IPlacement | undefined = segment[PLACEMENT];
    const entry: IAutoMovieScheduleEntry | undefined =
      record !== undefined &&
      record.motion === segment.motion &&
      record.start === segment.start &&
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
      family: segment.descriptor.family ?? segment.name,
      from: segment.entryTime,
      to: end,
      events: played(segment, end, entry?.events),
      contacts: segment.motion.contacts,
    };
  }
}

const PLACEMENT: unique symbol = Symbol("played action placement");

interface IPlacement {
  entry: IAutoMovieScheduleEntry;
  motion: IAutoMovieMotionHumanPrepared;
  start: number;
}

interface IRecordedSegment extends IAutoMovieMotionHumanSegment {
  [PLACEMENT]?: IPlacement;
}

// The motion's events on the segment's film clock.
function planned(
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieScheduleCue[] {
  return segment.motion.events.map(
    (event: IAutoMovieMotionEvent): IAutoMovieScheduleCue => ({
      name: event.name,
      seconds: segment.start + event.share * segment.motion.duration,
    }),
  );
}
