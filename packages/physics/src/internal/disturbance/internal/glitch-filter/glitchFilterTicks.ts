/**
 * Convert a reference glitch window of `count` updates at `period` seconds
 * into the nearest whole count of updates at `dt` seconds, at least one.
 */
export function glitchFilterTicks(
  count: number,
  period: number,
  dt: number,
): number {
  return Math.max(1, Math.round((count * period) / dt));
}
