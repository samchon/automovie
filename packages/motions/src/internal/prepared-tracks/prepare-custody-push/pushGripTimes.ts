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
  const position: Set<number> = new Set();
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
    // Root clearance keys can move the shoulders independently of foot events.
    for (const track of tracks)
      if (track.type === "root" && track.start < end && track.end > start) {
        add(track.start);
        add(track.end);
        for (const time of track.rotation.times)
          if (track.start <= time && time <= track.end) add(time);
        for (const time of track.position.times)
          if (
            track.start <= time &&
            time <= track.end &&
            start < time &&
            time < end
          )
            position.add(time);
      }
  }
  const checks: Set<number> = new Set(times);
  function observe(): void {
    const ordered: number[] = [...times].sort((a, b): number => a - b);
    for (let i: number = 1; i < ordered.length; ++i)
      checks.add((ordered[i - 1]! + ordered[i]!) / 2);
  }
  observe();
  const count: number = times.size;
  for (const time of position) {
    times.add(time);
    checks.add(time);
  }
  if (times.size !== count) observe();
  return [...checks].sort((a, b): number => a - b);
}
