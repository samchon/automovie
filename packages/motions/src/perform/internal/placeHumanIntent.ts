import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanRegistration,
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
import { prepareHumanContext } from "./prepareHumanContext";
import { prepareHumanTransition } from "./prepareHumanTransition";
import { readHumanEntry } from "./readHumanEntry";
import { readHumanShare } from "./readHumanShare";
import { retimeHumanMotion } from "./retimeHumanMotion";

/*
 * The schedule's timing of one intent: its template prepared once from the
 * state its performer is in, its cut checked against the descriptors and its
 * motion added to its performer as data. A trial prepares and returns the
 * timing alone, for an alignment that asks where an event falls; the placement
 * then retimes its own motion to keep that event's lead.
 */
export function placeHumanIntent(
  self: IAutoMovieMotionHumanPerformanceState,
  intent: IAutoMovieIntent,
  start: number,
  entries: readonly IAutoMovieScheduleEntry[],
  where: IAutoMovieMotionHumanRefusal.IWhere,
  trial: boolean,
): IAutoMovieIntentTiming {
  const person: IAutoMovieMotionHumanSegment.IPerson =
    HumanPerformanceRead.person(self, intent.subject);
  const name: AutoMovieMotionHumanActionKey = intent.capability;
  const row: IAutoMovieMotionHumanRegistration = registered(self, name);
  const family: AutoMovieMotionHumanActionKey = row.descriptor.family ?? name;
  const params: object = HumanPerformanceStyle.params(
    family,
    {
      ...((intent.parameters?.params as object | undefined) ?? {}),
      ...row.descriptor.fixed,
    },
    person.performer.style,
  );
  const over: boolean = intent.parameters?.over === true;
  const previous: IAutoMovieMotionHumanSegment | undefined = carrier(
    self,
    person,
    intent,
    row,
    start,
    over,
  );
  const before: IAutoMovieScheduleEntry | undefined = [...entries]
    .reverse()
    .find(
      (entry: IAutoMovieScheduleEntry): boolean =>
        entry.subject === intent.subject && !self.riding.has(entry.index),
    );
  if (!over && previous !== undefined && before !== undefined)
    previous.end = self.clipped.get(before.index) ?? before.end;
  admitStart(name, previous, start, over);
  const cut: IAutoMovieMotionHumanInterruptRow | undefined = over
    ? undefined
    : (trial ? HumanSegmentCut.provisional : HumanSegmentCut.row)({
        subject: intent.subject,
        previous,
        before,
        name,
        start,
        accepts: row.descriptor.accepts ?? {},
        family,
      });
  const entry: IAutoMovieMotionHumanEntryState = readHumanEntry(
    person,
    previous,
    start,
  );
  const context: prepareHumanContext.IResult = prepareHumanContext(self, {
    intent,
    person,
    row,
    params,
    entry,
    start,
    entries,
    previous,
    over,
  });
  const motion: IAutoMovieMotionHumanPrepared = aligned(
    self,
    intent,
    row.template(context),
    trial,
  );
  admitHumanEvents(name, motion);
  const share: number =
    cut === undefined ? 0 : readHumanShare(cut.entry, motion);
  const timing: IAutoMovieIntentTiming = humanPlacedTiming(motion, share);
  if (trial) return timing;

  // An action aligned into its performer's previous one ends that one where
  // it starts, as the cut the descriptors just allowed.
  if (!over && previous !== undefined && start < previous.end - 1e-9) {
    previous.end = start;
    self.clipped.set(previous.entry, start);
    HumanPerformanceContacts.cutHolds(person, previous.entry, start);
  }
  const segment: IAutoMovieMotionHumanSegment = {
    index: over ? person.overlays.length : person.segments.length,
    entry: entries.length,
    id: intent.anchor ?? name,
    name,
    params,
    descriptor: row.descriptor,
    context,
    motion,
    start: start - share * motion.duration,
    entryTime: start,
    end: start + timing.duration,
    stops: [],
    composed: motion,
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
    self.anchors.set(
      intent.anchor,
      Object.assign(segment, { subject: intent.subject }),
    );
  composeHumanPerson(person);
  return AutoMovieMotionHumanRefusal.located(
    where,
    (): IAutoMovieIntentTiming => timing,
  );
}

/*
 * The template an intent names.
 */
function registered(
  self: IAutoMovieMotionHumanPerformanceState,
  name: AutoMovieMotionHumanActionKey,
): IAutoMovieMotionHumanRegistration {
  const row: IAutoMovieMotionHumanRegistration | undefined =
    self.templates.get(name);
  if (row === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "act",
      value: name,
      feasible: { kind: "alternatives", values: [...self.templates.keys()] },
      reason: `no action is named ${name}`,
      fix: "name an action of the vocabulary, or register the template that performs it (the performance's templates)",
    });
  return row;
}

/*
 * The action an intent follows, or rides when it is performed over one.
 */
function carrier(
  self: IAutoMovieMotionHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  intent: IAutoMovieIntent,
  row: IAutoMovieMotionHumanRegistration,
  start: number,
  over: boolean,
): IAutoMovieMotionHumanSegment | undefined {
  if (!over) return person.segments.at(-1);
  const name: AutoMovieMotionHumanActionKey = intent.capability;
  if (row.descriptor.overlay !== true)
    throw new AutoMovieMotionHumanRefusal({
      kind: "channel",
      axis: "over",
      value: name,
      feasible: {
        kind: "alternatives",
        values: [...self.templates].flatMap(
          ([key, each]: [string, IAutoMovieMotionHumanRegistration]): string[] =>
            each.descriptor.overlay === true ? [key] : [],
        ),
      },
      reason: `${name} moves the whole body, so it cannot be performed over another action`,
      fix: `perform ${name} as an action of its own, or put one of the listed actions over the carrier`,
    });
  const found: IAutoMovieMotionHumanSegment | undefined =
    person.segments.findLast(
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
