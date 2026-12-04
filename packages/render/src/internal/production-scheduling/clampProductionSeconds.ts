/**
 * Clamp a seek time to the closed production interval. Duration is positive
 * seconds; a nonpositive duration throws before placement.
 */
export function clampProductionSeconds(
  seconds: number,
  duration: number,
): number {
  if (duration <= 0) throw new Error("Production duration must be positive");
  return Math.max(0, Math.min(duration, seconds));
}
