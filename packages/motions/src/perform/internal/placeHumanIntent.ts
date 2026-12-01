import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerformanceContacts } from "./HumanPerformanceContacts";
import { HumanPerformanceOverlays } from "./HumanPerformanceOverlays";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { HumanPerformanceStyle } from "./HumanPerformanceStyle";
import { HumanSegmentCut } from "./HumanSegmentCut";
import { admitHumanEvents } from "./admitHumanEvents";
import { composeHumanPerson } from "./composeHumanPerson";
import { humanPlacedTiming } from "./humanPlacedTiming";
import { paceHumanMotion } from "./paceHumanMotion";
import { prepareHumanContext } from "./prepareHumanContext";
import { prepareHumanTransition } from "./prepareHumanTransition";
import { readHumanEntry } from "./readHumanEntry";
import { readHumanPlaying } from "./readHumanPlaying";
import { readHumanShare } from "./readHumanShare";
import { retimeHumanMotion } from "./retimeHumanMotion";

/*
 * The schedule's timing of one intent: its template prepared once from the
 * state its performer is in, its cut checked against the two motions and its
 * motion added to its performer as data. A trial prepares and returns the
 * timing alone, for an alignment that asks where an event falls; the placement
 * then retimes its own motion to keep that event's lead.
 */
export function placeHumanIntent(
  self: IAutoMovieMotionHumanPerformanceState,
  intent: IAutoMovieIntent,
  start: number,
  entries: readonly IAutoMovieScheduleEntry[],
  trial: boolean,
): IAutoMovieIntentTiming {
  const person: IAutoMovieMotionHumanSegment.IPerson =
    HumanPerformanceRead.person(self, intent.subject);
  const name: AutoMovieMotionHumanActionKey = intent.capability;
  const playing: IAutoMovieMotionHumanPlaying = readHumanPlaying(intent);
  const params: object = HumanPerformanceStyle.params(
    name,
    playing.params,
    person.performer.style,
  );
  const over: boolean = intent.parameters?.over === true;
  const previous: IAutoMovieMotionHumanSegment | undefined = carrier(
    person,
    intent,
    start,
    over,
  );
  const before: IAutoMovieScheduleEntry | undefined = [...entries]
    .reverse()
    .find(
      (entry: IAutoMovieScheduleEntry): boolean =>
        entry.subject === intent.subject && self.riding[entry.index] !== true,
    );
  if (!over && previous !== undefined && before !== undefined)
    previous.end = self.clipped[before.index] ?? before.end;
  admitStart(name, previous, start, over);
  const entry: IAutoMovieMotionHumanEntryState = readHumanEntry(
    person,
    previous,
    start,
  );
  const first: paceHumanMotion.IPaced = paceHumanMotion(
    prepareHumanContext(self, {
      intent,
      person,
      playing,
      params,
      entry,
      start,
      entries,
      previous,
      over,
    }),
    playing.template,
  );
  if (over && first.motion.overlay !== true)
    throw new AutoMovieMotionHumanRefusal({
      kind: "channel",
      axis: "over",
      value: name,
      reason: `${name} moves the whole body, so it cannot be performed over another action`,
      fix: `perform ${name} as an action of its own`,
    });
  const entered: HumanSegmentCut.IEntered = {
    subject: intent.subject,
    previous,
    before,
    name,
    start,
    accepts: first.motion.accepts ?? {},
    family: first.motion.family ?? name,
  };
  const cut: IAutoMovieMotionHumanInterruptRow | undefined = over
    ? undefined
    : trial
      ? HumanSegmentCut.provisional(entered)
      : HumanSegmentCut.row(entered);
  const share: number =
    cut === undefined ? 0 : readHumanShare(cut.entry, first.motion);
  // A cut that enters within the action puts its time zero before the cut, and
  // the action is prepared again there.
  const placed: paceHumanMotion.IPaced =
    share > 0
      ? paceHumanMotion(
          { ...first.context, start: start - share * first.motion.duration },
          playing.template,
        )
      : first;
  const motion: IAutoMovieMotionHumanPrepared = aligned(
    self,
    intent,
    placed.motion,
    trial,
  );
  admitHumanEvents(name, motion);
  const timing: IAutoMovieIntentTiming = humanPlacedTiming(motion, share);
  if (trial) return timing;

  // An action aligned into its performer's previous one ends that one where
  // it starts, as the cut the motions just allowed.
  if (!over && previous !== undefined && start < previous.end - 1e-9) {
    previous.end = start;
    self.clipped[previous.entry] = start;
    HumanPerformanceContacts.cutHolds(person, previous.entry, start);
  }
  const segment: IAutoMovieMotionHumanSegment = {
    index: over ? person.overlays.length : person.segments.length,
    entry: entries.length,
    id: intent.anchor ?? name,
    name,
    params,
    context: { ...placed.context, start: start - share * motion.duration },
    motion,
    start: start - share * motion.duration,
    entryTime: start,
    end: start + timing.duration,
    stops: [],
    composed: { motion, free: motion, inputs: [] },
  };
  if (over && previous !== undefined)
    HumanPerformanceOverlays.place(self, person, previous, segment);
  else {
    if (previous !== undefined)
      segment.transition = prepareHumanTransition(
        person,
        previous,
        segment,
        cut,
      );
    HumanPerformanceContacts.hold(person, segment, false);
    person.segments.push(segment);
  }
  if (intent.anchor !== undefined)
    self.anchors.push(Object.assign(segment, { subject: intent.subject }));
  composeHumanPerson(person);
  return timing;
}

/*
 * The action an intent follows, or rides when it is performed over one.
 */
function carrier(
  person: IAutoMovieMotionHumanSegment.IPerson,
  intent: IAutoMovieIntent,
  start: number,
  over: boolean,
): IAutoMovieMotionHumanSegment | undefined {
  if (!over) return person.segments.at(-1);
  const name: AutoMovieMotionHumanActionKey = intent.capability;
  const found: IAutoMovieMotionHumanSegment | undefined =
    [...person.segments].reverse().find(
      (segment: IAutoMovieMotionHumanSegment): boolean =>
        segment.entryTime <= start + 1e-9,
    );
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "over",
      value: name,
      reason: `${name} is performed over an action, and ${intent.subject} performs none at ${start.toFixed(2)} s`,
      fix: "append the action that carries the body first, then put self one over it",
    });
  return found;
}

/*
 * An action starts within the film and no earlier than the one before it.
 */
function admitStart(
  name: AutoMovieMotionHumanActionKey,
  previous: IAutoMovieMotionHumanSegment | undefined,
  start: number,
  over: boolean,
): void {
  const floor: number = over ? 0 : (previous?.entryTime ?? 0);
  if (start >= floor - 1e-9) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "cut",
    axis: "sync",
    value: start,
    feasible: {
      kind: "range",
      minimum: Math.max(0, floor),
      maximum: null,
      unit: "s",
    },
    reason: `${name} would start at ${start.toFixed(2)} s, before ${
      start < -1e-9 || previous === undefined
        ? "the film begins"
        : `${previous.name} begins at ${previous.entryTime.toFixed(2)} s`
    }`,
    fix: "align it to a later instant, or give it a smaller negative offset",
  });
}

/*
 * A motion whose aligned event keeps the lead the alignment read, by its data's
 * time scale alone.
 */
function aligned(
  self: IAutoMovieMotionHumanPerformanceState,
  intent: IAutoMovieIntent,
  motion: IAutoMovieMotionHumanPrepared,
  trial: boolean,
): IAutoMovieMotionHumanPrepared {
  const kept: IAutoMovieMotionHumanPerformanceState.IAligned | undefined =
    trial || self.aligned?.intent !== intent ? undefined : self.aligned;
  if (kept === undefined) return motion;
  const event: IAutoMovieMotionEvent | undefined = motion.events.find(
    (each: IAutoMovieMotionEvent): boolean => each.name === kept.instant,
  );
  const own: number = (event?.share ?? 1) * motion.duration;
  return own <= 0 || kept.lead <= 0
    ? motion
    : retimeHumanMotion(motion, kept.lead / own);
}
