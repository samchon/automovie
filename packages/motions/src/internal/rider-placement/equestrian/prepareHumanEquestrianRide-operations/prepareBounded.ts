import type { IBoundedLimits } from "./IBoundedLimits";

/**
 * Add a joint offset within the body's angle range. A missing degree of freedom
 * stays untouched.
 */
export function prepareBounded(
  limits: IBoundedLimits | null | undefined,
): (start: number, delta: number) => number {
  return (start: number, delta: number): number =>
    limits === null || limits === undefined || delta === 0
      ? start
      : Math.max(limits.min, Math.min(limits.max, start + delta));
}
