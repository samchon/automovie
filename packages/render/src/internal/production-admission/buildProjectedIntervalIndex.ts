import type { IProjectedIntervalIndex } from "./IProjectedIntervalIndex";
import type { IProjectedMotionInterval } from "./IProjectedMotionInterval";

/** Build centered interval trees over second and frame spans in O(N log N). */
export function buildProjectedIntervalIndex(
  intervals: readonly IProjectedMotionInterval[],
): IProjectedIntervalIndex {
  return {
    bySecond: buildNode(
      intervals,
      (entry): number => entry.start,
      (entry): number => entry.end,
    ),
    byFrame: buildNode(
      intervals,
      (entry): number => entry.firstFrame,
      (entry): number => entry.endFrame,
    ),
  };
}

function buildNode(
  entries: readonly IProjectedMotionInterval[],
  low: (entry: IProjectedMotionInterval) => number,
  high: (entry: IProjectedMotionInterval) => number,
): IProjectedIntervalIndex.INode | null {
  if (entries.length === 0) return null;
  const points: number[] = [];
  let minStart: number = Infinity;
  let maxEnd: number = -Infinity;
  for (const entry of entries) {
    const s: number = low(entry);
    const e: number = high(entry);
    if (s < minStart) minStart = s;
    if (e > maxEnd) maxEnd = e;
    points.push(s, e);
  }
  points.sort((a, b): number => a - b);
  const center: number = points[points.length >>> 1]!;
  const leftEntries: IProjectedMotionInterval[] = [];
  const rightEntries: IProjectedMotionInterval[] = [];
  const mid: IProjectedMotionInterval[] = [];
  for (const entry of entries) {
    if (high(entry) < center) leftEntries.push(entry);
    else if (low(entry) > center) rightEntries.push(entry);
    else mid.push(entry);
  }
  const byStart: IProjectedMotionInterval[] = [...mid].sort(
    (a, b): number => low(a) - low(b) || a.order - b.order,
  );
  const byEnd: IProjectedMotionInterval[] = [...mid].sort(
    (a, b): number => high(b) - high(a) || a.order - b.order,
  );
  return {
    center,
    minStart,
    maxEnd,
    byStart,
    byEnd,
    left: buildNode(leftEntries, low, high),
    right: buildNode(rightEntries, low, high),
  };
}
