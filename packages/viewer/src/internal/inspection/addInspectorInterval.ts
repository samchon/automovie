/**
 * Add a closed range to a sorted list of separate closed intervals.
 *
 * Intervals at most `gap` apart are one: a gap of 1 joins neighboring whole
 * numbers, a gap of 0 joins only what touches. The list holds one interval per
 * separate stretch, however often a range is added.
 *
 * @param intervals The intervals in ascending order, updated in place.
 * @param first First value of the range.
 * @param last Last value of the range, at least `first`.
 * @param gap Largest distance between two joined intervals.
 * @returns `known` when one interval already holds the range, `extended` when
 *   it reached one or more and they became one, `new` when it reached none.
 */
export function addInspectorInterval(
  intervals: [first: number, last: number][],
  first: number,
  last: number,
  gap: number,
): "known" | "extended" | "new" {
  // The first interval that is not entirely before the range.
  let start: number = 0;
  let after: number = intervals.length;
  while (start < after) {
    const middle: number = (start + after) >>> 1;
    if (intervals[middle]![1] + gap >= first) after = middle;
    else start = middle + 1;
  }
  let end: number = start;
  while (end < intervals.length && intervals[end]![0] <= last + gap) ++end;
  if (end === start) {
    intervals.splice(start, 0, [first, last]);
    return "new";
  }
  const from: number = intervals[start]![0];
  const to: number = intervals[end - 1]![1];
  if (end === start + 1 && from <= first && last <= to) return "known";
  intervals.splice(start, end - start, [
    Math.min(from, first),
    Math.max(to, last),
  ]);
  return "extended";
}
