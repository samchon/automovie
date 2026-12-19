import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { defaultsNumber } from "../defaults/defaultsNumber";
import { INTERVAL } from "../device-touch/type-text-timing/INTERVAL";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { varyTransport } from "../motion-compiler/variation/varyTransport";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareJitter } from "../striking-timing/human-skill/prepareJitter";
import { AutoMovieMotionHumanVariation as Variation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import type { IPressSitesEntry } from "./IPressSitesEntry";
import type { IPressSitesSchedule } from "./IPressSitesSchedule";
import type { IScheduleOptions } from "./IScheduleOptions";
import { preparePressSitesAssignments } from "./preparePressSitesAssignments";
import { pressSitesEntryPoint } from "./pressSitesEntryPoint";

/** Resolve a press row's touch, down, lift and rest seconds and defaults. */
export function preparePressSitesSchedule(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  props: IAutoMovieMotionHumanPartPressSites.IProps<string>,
  options: IScheduleOptions,
): IAutoMovieResult<IPressSitesSchedule, IAutoMovieMotionError, null> {
  const contacts = props.contacts;
  if (contacts.length === 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${axis}.contacts`,
      value: 0,
      reason: "a press row needs at least one contact",
      fix: "declare one or more pressed sites",
    }, context.offset);
  const timed: boolean[] = contacts.map((contact) => contact.time !== undefined);
  const explicit: boolean = timed.some((value) => value);
  if (explicit && !timed.every((value) => value))
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${axis}.contacts`,
      value: contacts.map((contact) => contact.time ?? null),
      reason: "a press row names every contact's time or paces every contact",
      fix: "give all contacts a time, or omit every contact's time to pace the row",
    }, context.offset);
  const defaults: IAutoMovieMotionHumanDefault.IUse[] = [];
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  const uses = new Set<string>();
  function note(d: IAutoMovieMotionHumanDefault.INumbered): number {
    if (!uses.has(d.use.key)) {
      uses.add(d.use.key);
      defaults.push(d.use);
    }
    return d.value;
  }
  let travelDefault: number | undefined;
  function travelOf(index: number): IAutoMovieResult<number, IAutoMovieMotionError, null> {
    const contact = contacts[index]!;
    if (contact.travel === undefined) {
      travelDefault ??= note(defaultsNumber(context, { key: "press.travel" }));
      return { success: true, value: travelDefault };
    }
    return admitHumanNumericRange(
      `${axis}.contacts[${index}].travel`,
      contact.travel,
      { kind: "range", minimum: 0, maximum: null, unit: "m" },
    );
  }
  let speed: number | undefined;
  const peak: number =
    AutoMovieCoreMotionSampling.prepareMinimumJerk().rate(0.5);
  function descentOf(travel: number): number {
    if (travel === 0) return 0;
    if (speed === undefined)
      speed = note(defaultsNumber(context, { key: "trace.velocity" }));
    if (!(speed > 0) || !Number.isFinite(speed))
      throw new Error("trace.velocity default must be a positive finite speed");
    return (peak * travel) / speed;
  }
  for (const [index, contact] of contacts.entries()) {
    if (contact.after !== undefined) {
      const admitted = admitHumanNumericRange(
        `${axis}.contacts[${index}].after`,
        contact.after,
        { kind: "range", minimum: 0, maximum: null, unit: "s" },
      );
      if (!admitted.success) return admitted;
      if (explicit)
        return refuseHumanMotion({
          kind: "parameter",
          axis: `${axis}.contacts[${index}].after`,
          value: contact.after,
          reason: "a timed contact is placed by its time, not by a wait before it",
          fix: "remove after or omit the contact's time to pace the row",
        }, context.offset);
    }
    for (const field of ["time", "touch", "hold", "rest"] as const) {
      const value = contact[field];
      if (typeof value === "number" && !Number.isFinite(value))
        return refuseHumanMotion({
          kind: "parameter",
          axis: `${axis}.contacts[${index}].${field}`,
          value,
          reason: "a press instant must be a finite number of seconds",
          fix: "give a finite number or a named instant",
        }, context.offset);
    }
  }
  if (explicit) {
    const entries: IPressSitesEntry[] = [];
    let seconds: number = 0;
    for (const [index, contact] of contacts.entries()) {
      const travel = travelOf(index);
      if (!travel.success) return travel;
      const descent: number = descentOf(travel.value);
      const time = options.resolveInstant(contact.time!, `${axis}.contacts[${index}].time`);
      if (!time.success) return time;
      if (time.value < 0)
        return refuseHumanMotion({
          kind: "parameter",
          axis: `${axis}.contacts[${index}].time`,
          value: contact.time,
          reason: "a press needs a nonnegative second from the row's time",
          fix: "give the contact a second at or after the row starts",
        }, context.offset);
      const touch = contact.touch === undefined
        ? { success: true as const, value: time.value - descent }
        : options.resolveInstant(contact.touch, `${axis}.contacts[${index}].touch`);
      if (!touch.success) return touch;
      if (typeof contact.touch === "number" && touch.value < 0)
        return refuseHumanMotion({
          kind: "parameter",
          axis: `${axis}.contacts[${index}].touch`,
          value: contact.touch,
          reason: "a press touches a nonnegative second from the row's time",
          fix: "give a nonnegative touch second",
        }, context.offset);
      let lift: number;
      if (contact.hold === undefined) {
        const hold = note(defaultsNumber(context, { key: "press.hold" }));
        lift = time.value + hold;
      } else if (typeof contact.hold === "number") {
        const held = admitHumanNumericRange(
          `${axis}.contacts[${index}].hold`,
          contact.hold,
          { kind: "range", minimum: 0, maximum: null, unit: "s" },
        );
        if (!held.success) return held;
        lift = time.value + held.value;
      } else {
        const at = options.resolveInstant(contact.hold, `${axis}.contacts[${index}].hold`);
        if (!at.success) return at;
        lift = at.value;
      }
      const rest = contact.rest === undefined
        ? { success: true as const, value: lift + descent }
        : options.resolveInstant(contact.rest, `${axis}.contacts[${index}].rest`);
      if (!rest.success) return rest;
      if (typeof contact.rest === "number" && rest.value < 0)
        return refuseHumanMotion({
          kind: "parameter",
          axis: `${axis}.contacts[${index}].rest`,
          value: contact.rest,
          reason: "a press rests at a nonnegative second from the row's time",
          fix: "give a nonnegative rest second",
        }, context.offset);
      const ordered = validateOrder(
        axes(index),
        travel.value,
        touch.value,
        time.value,
        lift,
        rest.value,
        context,
      );
      if (!ordered.success) return ordered;
      entries.push({
        index,
        time: time.value,
        touch: touch.value,
        lift,
        rest: rest.value,
        travel: travel.value,
      });
      seconds = Math.max(seconds, rest.value);
    }
    return { success: true, value: { entries, seconds, defaults, variations } };
  }
  const assignments = preparePressSitesAssignments(
    context,
    props,
    () => options.frameTime,
    axis,
  );
  if (!assignments.success) return assignments;
  const first = assignments.value[0]!;
  const bones = preparePoseBones(context.body)(context.entry.pose);
  const entry = pressSitesEntryPoint(
    context.body,
    bones,
    first.side,
    first.digit,
  );
  const distance: number = AutoMovieCoreVector3.distance(entry, first.frame.position);
  const arrival = varyTransport(context, { distance, target: 0 });
  if (!arrival.success) return arrival;
  variations.push(...arrival.value.uses);
  const qualified: ReturnType<typeof Variation.quantity> = Variation.quantity(
    context,
    { range: INTERVAL },
  );
  variations.push(qualified.use);
  const interval: number = qualified.value;
  const jitter = prepareJitter(context.skill);
  const entries: IPressSitesEntry[] = [];
  let previousTime: number | undefined;
  let seconds: number = 0;
  for (const [index, contact] of contacts.entries()) {
    const travel = travelOf(index);
    if (!travel.success) return travel;
    const descent: number = descentOf(travel.value);
    let time: number;
    let touch: number;
    if (index === 0) {
      touch = arrival.value.duration + (contact.after ?? 0);
      if (contact.touch !== undefined) {
        const authored = options.resolveInstant(contact.touch, `${axis}.contacts[${index}].touch`);
        if (!authored.success) return authored;
        touch = authored.value;
      }
      time = touch + descent;
    } else {
      const span: number = jitter(
        context.random(`key${index}`),
        interval,
      ) + (contact.after ?? 0);
      time = previousTime! + span;
      if (contact.touch === undefined) touch = time - descent;
      else {
        const authored = options.resolveInstant(contact.touch, `${axis}.contacts[${index}].touch`);
        if (!authored.success) return authored;
        touch = authored.value;
      }
    }
    if (typeof contact.touch === "number" && touch < 0)
      return refuseHumanMotion({
        kind: "parameter",
        axis: `${axis}.contacts[${index}].touch`,
        value: contact.touch,
        reason: "a press touches a nonnegative second from the row's time",
        fix: "give a nonnegative touch second",
      }, context.offset);
    let lift: number;
    if (contact.hold === undefined) {
      const hold = note(defaultsNumber(context, { key: "press.hold" }));
      lift = time + hold;
    } else if (typeof contact.hold === "number") {
      const held = admitHumanNumericRange(
        `${axis}.contacts[${index}].hold`,
        contact.hold,
        { kind: "range", minimum: 0, maximum: null, unit: "s" },
      );
      if (!held.success) return held;
      lift = time + held.value;
    } else {
      const at = options.resolveInstant(contact.hold, `${axis}.contacts[${index}].hold`);
      if (!at.success) return at;
      lift = at.value;
    }
    let rest: number;
    if (contact.rest === undefined) rest = lift + descent;
    else {
      const authored = options.resolveInstant(contact.rest, `${axis}.contacts[${index}].rest`);
      if (!authored.success) return authored;
      rest = authored.value;
    }
    if (typeof contact.rest === "number" && rest < 0)
      return refuseHumanMotion({
        kind: "parameter",
        axis: `${axis}.contacts[${index}].rest`,
        value: contact.rest,
        reason: "a press rests at a nonnegative second from the row's time",
        fix: "give a nonnegative rest second",
      }, context.offset);
    const ordered = validateOrder(axes(index), travel.value, touch, time, lift, rest, context);
    if (!ordered.success) return ordered;
    entries.push({ index, time, touch, lift, rest, travel: travel.value });
    previousTime = time;
    seconds = Math.max(seconds, rest);
  }
  return { success: true, value: { entries, seconds, defaults, variations } };

  function axes(index: number): string {
    return `${axis}.contacts[${index}]`;
  }
}

function validateOrder(
  at: string,
  travel: number,
  touch: number,
  time: number,
  lift: number,
  rest: number,
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieResult<null, IAutoMovieMotionError, null> {
  if (
    touch > time ||
    time > lift ||
    lift > rest ||
    (travel > 0 && (touch >= time || rest <= lift))
  )
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${at}.${
        touch > time ? "touch" : time > lift ? "hold" : lift > rest ? "rest" : "time"
      }`,
      value: [touch, time, lift, rest],
      reason:
        "a press touches at rest before it is fully down, holds, and returns to rest",
      fix: "place touch <= time <= lift <= rest with positive travel time around the hold",
    }, context.offset + time);
  if (![touch, time, lift, rest].every((value) => Number.isFinite(value)))
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${at}.time`,
      value: time,
      reason: "a press needs finite instants",
      fix: "give finite seconds or named instants",
    }, context.offset);
  return { success: true, value: null };
}
