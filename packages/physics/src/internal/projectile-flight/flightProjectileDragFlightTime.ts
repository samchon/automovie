/**
 * Reject an unbounded chunk request before allocation; finite prelaunch reads
 * hold the launch.
 */
export function flightProjectileDragFlightTime(t: number): number {
  if (!Number.isFinite(t))
    throw new RangeError("projectile flight time must be bounded");
  return Math.max(0, t);
}
