import type { IAutoMovieMotionHumanPreparedLimb } from "@automovie/interface";

import { readHumanArmFrameGrid } from "../arm-trajectory/readHumanArmFrameGrid";

/**
 * Visit pickup probes in time order. Only the first repair adds new repair
 * sites. Each later excursion vanishes at both adjacent sites, so only the
 * failed site needs another read before continuing to the next one.
 */
export function preparePickUpChecks(instants: readonly number[]) {
  const times: number[] = [...instants];
  const repaired: Set<number> = new Set();
  const probes: Set<number> = new Set();
  let index: number = 0;
  let firstRepair: number | undefined;
  function next() {
    // Earlier original sites passed before subdivision. New midpoints
    // always need a read, even if the first repair happened near the end.
    while (index < times.length) {
      const time: number = times[index]!;
      const start: number = times[index - 1] ?? 0;
      const end: number = times[index + 1] ?? time;
      ++index;
      if (firstRepair !== undefined && time < firstRepair && instants.includes(time)) continue;
      return { start, time, end, tried: repaired.has(time) };
    }
    return undefined;
  }
  function changed(
    start: number,
    time: number,
    end: number,
    track: IAutoMovieMotionHumanPreparedLimb,
  ): void {
    if (firstRepair === undefined) {
      firstRepair = time;
      for (let i: number = times.length - 1; i >= 0; --i) {
        const a: number = times[i - 1] ?? 0;
        const b: number = times[i]!;
        const mid: number = a + (b - a) / 2;
        if (a < mid && mid < b) times.splice(i, 0, mid);
      }
      index = 0;
    } else --index;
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
  return { next, changed, probes, times };
}
