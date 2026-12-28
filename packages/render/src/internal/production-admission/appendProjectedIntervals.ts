import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IProjectedIntervalIndex } from "./IProjectedIntervalIndex";
import type { IProjectedMotionInterval } from "./IProjectedMotionInterval";

/** Show the spatial witness only where its instant belongs to the requested sample. */
export function appendProjectedIntervals(
  findings: IAutoMovieInspectionDiagnostics.IFinding[],
  index: IProjectedIntervalIndex,
  filmTime: number,
  frame: number,
  window: IAutoMovieInspectionDiagnostics.IInterval | undefined,
  exact: boolean,
): void {
  const hits: IProjectedMotionInterval[] = [];
  if (window !== undefined) {
    if (window.start < window.end)
      queryWindow(index.bySecond, window.start, window.end, hits);
  } else if (exact) {
    queryPoint(
      index.bySecond,
      filmTime,
      (entry): number => entry.start,
      (entry): number => entry.end,
      hits,
    );
  } else {
    queryPoint(
      index.byFrame,
      frame,
      (entry): number => entry.firstFrame,
      (entry): number => entry.endFrame,
      hits,
    );
  }
  if (hits.length > 1) hits.sort((a, b): number => a.order - b.order);
  for (const { finding, summary, witnessSecond, witnessFrame } of hits) {
    const witnessHere: boolean =
      witnessSecond === undefined ||
      (window !== undefined
        ? witnessSecond >= window.start && witnessSecond < window.end
        : exact
          ? witnessSecond === filmTime
          : witnessFrame === frame);
    findings.push(witnessHere ? finding : summary);
  }
}

function queryPoint(
  node: IProjectedIntervalIndex.INode | null,
  value: number,
  low: (entry: IProjectedMotionInterval) => number,
  high: (entry: IProjectedMotionInterval) => number,
  hits: IProjectedMotionInterval[],
): void {
  let current: IProjectedIntervalIndex.INode | null = node;
  while (current !== null) {
    if (value < current.minStart || value > current.maxEnd) return;
    if (value < current.center) {
      for (const entry of current.byStart) {
        if (low(entry) > value) break;
        hits.push(entry);
      }
      current = current.left;
    } else if (value > current.center) {
      for (const entry of current.byEnd) {
        if (high(entry) < value) break;
        hits.push(entry);
      }
      current = current.right;
    } else {
      for (const entry of current.byStart) hits.push(entry);
      return;
    }
  }
}

function queryWindow(
  node: IProjectedIntervalIndex.INode | null,
  start: number,
  end: number,
  hits: IProjectedMotionInterval[],
): void {
  if (node === null || node.maxEnd < start || node.minStart >= end) return;
  if (end <= node.center) {
    for (const entry of node.byStart) {
      if (entry.start >= end) break;
      if (entry.end >= start) hits.push(entry);
    }
    queryWindow(node.left, start, end, hits);
    return;
  }
  if (start > node.center) {
    for (const entry of node.byEnd) {
      if (entry.end < start) break;
      if (entry.start < end) hits.push(entry);
    }
    queryWindow(node.right, start, end, hits);
    return;
  }
  for (const entry of node.byStart) hits.push(entry);
  queryWindow(node.left, start, end, hits);
  queryWindow(node.right, start, end, hits);
}
