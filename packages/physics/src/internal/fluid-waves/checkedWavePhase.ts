/**
 * Return a fluid wave phase unchanged, or throw when its own arithmetic
 * overflowed.
 *
 * @throws RangeError If the phase overflowed.
 */
export function checkedWavePhase(angle: number): number {
  // A far point or a late time overflows the accumulated phase, and overflows of both signs may meet in it.
  if (Math.abs(angle) < Infinity) return angle;
  throw new RangeError("The fluid wave phase is unrepresentable.");
}
