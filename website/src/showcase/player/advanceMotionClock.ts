/** Seconds for which the last pose stands before an example starts again. */
const REST: number = 0.8;

/**
 * Move the clock of a repeating example on.
 *
 * @param clock Seconds since the example began. Past its length, its last pose rests.
 * @param passed Seconds that went by.
 * @param duration Length of the example, seconds.
 * @returns The clock afterwards, begun again when the rest is over.
 */
export function advanceMotionClock(clock: number, passed: number, duration: number): number {
  return (clock + passed) % (duration + REST);
}
