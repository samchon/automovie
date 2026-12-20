/**
 * Return a water wave phase unchanged, or throw when it is not finite.
 *
 * @throws RangeError If the phase overflowed or a non-finite time or position
 *   made it NaN.
 */
export function checkedWaterPhase(angle: number): number {
  // A far point or late time overflows the accumulated phase, and an infinite
  // time read against an infinite phase offset leaves NaN.
  if (!Number.isFinite(angle))
    throw new RangeError("The water wave phase is unrepresentable.");
  return angle;
}
