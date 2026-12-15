import type { IAutoMovieMotionHumanPreparedLimb } from "@automovie/interface";

import { readHumanArmFrameGrid } from "../arm-trajectory/readHumanArmFrameGrid";

/**
 * Keep the verification grid independent of the free approach's fixed keys.
 * As in MoveIt2 5399d2990c18 validateAndImproveInterval, each accepted
 * correction first splits a span into two spans with fixed endpoints.
 * A failed local fit can reopen the free approach if it rechecks the
 * previously accepted sites on the new trajectory.
 */
export function preparePickUpChecks(instants: readonly number[]) {
  const times: number[] = [...instants];
  const repaired: Set<number> = new Set();
  const probes: Set<number> = new Set();
  const visited: Set<number> = new Set();
  let index: number = 0;
  let refined: boolean = false;
  let approachGrid: number[] | undefined;
  let closure: { time: number; start: number } | undefined;
  function subdivide(): void {
    if (refined) return;
    refined = true;
    for (let i: number = times.length - 1; i >= 0; --i) {
      const a: number = times[i - 1] ?? 0;
      const b: number = times[i]!;
      const mid: number = a + (b - a) / 2;
      if (a < mid && mid < b) times.splice(i, 0, mid);
    }
  }
  function approach(track: IAutoMovieMotionHumanPreparedLimb, closed: number, time: number) {
    subdivide();
    if (approachGrid === undefined) {
      const knots: Set<number> = new Set([0, ...times.filter((t: number): boolean => t <= closed)]);
      for (const curve of [track.swivel, track.twist, track.position, track.rotation, track.wrist])
        for (const key of curve?.times ?? [])
          if (0 < key && key < closed) knots.add(key);
      for (const key of readHumanArmFrameGrid(...[...knots].sort((a, b) => a - b)))
        knots.add(key);
      approachGrid = [...knots].filter((t: number): boolean => t > 0 && t < closed)
        .sort((a, b) => a - b);
      const stop: number = times.indexOf(closed);
      closure = { time: closed, start: times[stop - 1] ?? 0 };
      times.splice(0, stop, ...approachGrid);
    }
    let start: number = Math.max(0, track.start);
    let end: number = Math.min(closed, track.end);
    for (const key of repaired) {
      if (key < time) start = Math.max(start, key);
      if (key > time) end = Math.min(end, key);
    }
    return { start, end, sites: approachGrid };
  }
  function next() {
    while (index < times.length) {
      const time: number = times[index]!;
      // A dense probe immediately before closure cannot pin the elbow.
      let start: number = times[index - 1] ?? 0;
      if (closure?.time === time) {
        start = closure.start;
        for (const key of repaired)
          if (key < time) start = Math.max(start, key);
      }
      const end: number = times[index + 1] ?? time;
      ++index;
      if (visited.has(time)) continue;
      visited.add(time);
      return { start, time, end, tried: repaired.has(time) };
    }
    return undefined;
  }
  function interior(start: number, end: number): number[] {
    return [...repaired].filter((at: number): boolean => start < at && at < end);
  }
  function changed(
    start: number,
    time: number,
    end: number,
    track: IAutoMovieMotionHumanPreparedLimb,
  ): void {
    subdivide();
    for (const key of visited)
      if ((start < key && key < end) || key === time) visited.delete(key);
    index = 0;
    repaired.add(time);
    const knots: Set<number> = new Set([start, time, end]);
    for (const curve of [track.swivel, track.twist, track.position, track.rotation, track.wrist])
      for (const key of curve?.times ?? [])
        if (start < key && key < end) knots.add(key);
    const ordered: number[] = [...knots].sort((a: number, b: number): number => a - b);
    for (const at of readHumanArmFrameGrid(...ordered)) probes.add(at);
    for (const at of ordered) probes.add(at);
    // Include the peak rate of each excursion even on a sub-frame flank.
    probes.add(start + (time - start) / 2);
    if (time < end) probes.add(time + (end - time) / 2);
  }
  return { next, approach, interior, changed, probes, times };
}
