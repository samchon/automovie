import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

import { WALK_FOOT_EVENT } from "../../walk-step-schedule/WALK_FOOT_EVENT";

/** Observe the changing shoulder frame independently of the carrier keys. */
export function pushGripTimes(
  course: readonly number[],
  beneath: readonly IAutoMovieMotionHumanPreparedPart[],
  duration: number,
): number[] {
  const start: number = course[0]!;
  const end: number = course[course.length - 1]!;
  const times: Set<number> = new Set(course);
  function add(time: number): void {
    if (start < time && time < end) times.add(time);
  }
  for (const { tracks, events, contacts } of beneath) {
    // Use the walk's original seconds in preference to a round trip through
    // contact shares. A support without gait events supplies only its windows.
    let timed: boolean = false;
    for (const { name, time } of events)
      if (WALK_FOOT_EVENT.test(name)) {
        timed = true;
        add(time);
      }
    if (!timed)
      for (const contact of contacts)
        if (contact.part === "leftFoot" || contact.part === "rightFoot") {
          add(contact.start * duration);
          add(contact.end * duration);
        }
    // The walking root turns at mid-swing and landing. Its vertical position
    // also has numerical knots for ankle clearance, unrelated to hand events.
    for (const track of tracks)
      if (track.type === "root" && track.start < end && track.end > start) {
        add(track.start);
        add(track.end);
        for (const time of track.rotation.times)
          if (track.start <= time && time <= track.end) add(time);
        if (!timed)
          for (const time of track.position.times)
            if (track.start <= time && time <= track.end) add(time);
      }
  }
  const ordered: number[] = [...times].sort((a, b): number => a - b);
  const checks: number[] = [start];
  for (let i: number = 1; i < ordered.length; ++i) {
    const a: number = ordered[i - 1]!;
    const b: number = ordered[i]!;
    const middle: number = (a + b) / 2;
    if (a < middle && middle < b) checks.push(middle);
    checks.push(b);
  }
  return checks;
}
