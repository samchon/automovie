/**
 * Scalar half-open activity test at the step start; null end is unbounded.
 * Admission belongs to the caller, and the predicate neither retains nor clamps
 * its inputs.
 */
export function active(
  start: number,
  end: number | null,
  time: number,
): boolean {
  return time >= start && (end === null || time < end);
}
