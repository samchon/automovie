import type { IAutoMovieMotionClockPhase } from "@automovie/interface";

/**
 * Phases laid end to end a number of times, for a movement that repeats (a
 * wave, a pump, a key press). Each repetition's phases are numbered from 1:
 * `down` and `up` repeated twice are `down1`, `up1`, `down2`, `up2`.
 * Parameter span: The phases of one repetition, in order.
 * Parameter count: How many repetitions; a positive integer.
 * Returns: The phases, for sequence.
 * On a count that is not a positive integer.
 */
export function motionClockRepeat(
  span: readonly IAutoMovieMotionClockPhase[],
  count: number,
): IAutoMovieMotionClockPhase[] {
  if (count <= 0)
    throw new Error("A movement repeats a positive whole number of times");
  return Array.from(
    { length: count },
    (_: unknown, i: number): IAutoMovieMotionClockPhase[] =>
      span.map(
        (phase: IAutoMovieMotionClockPhase): IAutoMovieMotionClockPhase => ({
          name: `${phase.name}${i + 1}`,
          duration: phase.duration,
        }),
      ),
  ).flat();
}
