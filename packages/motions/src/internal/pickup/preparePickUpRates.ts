import type { IAutoMovieMotionHumanPreparedLimb } from "@automovie/interface";

import { readHumanArmFrameGrid } from "../arm-trajectory/readHumanArmFrameGrid";
import { HUMAN_ARM_COORDINATE_RATES } from "../arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";

type Read = (time: number) => readonly number[] | undefined;

/** Compare shoulder and elbow travel on each displayed interval. */
export function preparePickUpRates(
  start: number,
  peak: number,
  end: number,
  original: Read,
  track: Pick<IAutoMovieMotionHumanPreparedLimb, "position" | "rotation" | "swivel" | "twist" | "wrist">,
): (candidate: Read) => boolean {
  // Three equal pieces put the fastest part of the quintic inside the
  // middle secant even on a sub-frame flank. Include original reversals.
  const knots: Set<number> = new Set([
    start, start + (peak - start) / 3, peak - (peak - start) / 3,
    peak, peak + (end - peak) / 3, end - (end - peak) / 3, end,
  ]);
  for (const curve of [track.position, track.rotation, track.swivel, track.twist, track.wrist])
    for (const key of curve?.times ?? [])
      if (start < key && key < end) knots.add(key);
  const times: number[] = readHumanArmFrameGrid(...[...knots].sort((a: number, b: number): number => a - b));
  const prior: (readonly number[] | undefined)[] = [];
  return (candidate: Read): boolean => {
    let previous: ReturnType<Read> = candidate(start);
    if (previous === undefined) return false;
    for (let i: number = 1; i < times.length; ++i) {
      const next: ReturnType<Read> = candidate(times[i]!);
      if (next === undefined) return false;
      const duration: number = times[i]! - times[i - 1]!;
      for (let axis: number = 0; axis < 6; ++axis) {
        const travel: number = Math.abs(next[axis]! - previous[axis]!);
        if (travel <= HUMAN_ARM_COORDINATE_RATES[axis]! * duration) continue;
        const a: ReturnType<Read> = prior[i - 1] ??= original(times[i - 1]!);
        const b: ReturnType<Read> = prior[i] ??= original(times[i]!);
        if (!a || !b || travel > Math.abs(b[axis]! - a[axis]!)) return false;
      }
      previous = next;
    }
    return true;
  };
}
