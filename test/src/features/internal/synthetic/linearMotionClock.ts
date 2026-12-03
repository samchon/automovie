import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionEvent,
} from "@automovie/interface";

/**
 * A synthetic action clock whose progress is linear, for unit tests of a
 * function that reads a clock: its expected values follow from the window
 * shares alone, independent of the production clock's minimum-jerk curve.
 *
 * `start` is at 0 and `end` at the duration. `linear` and `ratio` are both 0
 * until the window opens, 1 from its close and linear between; a window of no
 * length steps at its close. `envelope` is the rise's progress less the fall's.
 * An unknown instant name throws, as the clock contract states. The clock
 * admits nothing else: the caller gives a positive duration and instants inside
 * it.
 *
 * @param duration The duration, seconds.
 * @param instants The named instants, without `start` and `end`.
 * @returns The clock.
 */
export function linearMotionClock(
  duration: number,
  instants: readonly IAutoMovieMotionClockInstant[],
): IAutoMovieMotionClock {
  const sorted: IAutoMovieMotionClockInstant[] = [...instants].sort(
    (
      a: IAutoMovieMotionClockInstant,
      b: IAutoMovieMotionClockInstant,
    ): number => a.time - b.time,
  );
  function time(name: string): number {
    if (name === "start") return 0;
    if (name === "end") return duration;
    const found: IAutoMovieMotionClockInstant | undefined = sorted.find(
      (instant: IAutoMovieMotionClockInstant): boolean => instant.name === name,
    );
    if (found === undefined) throw new Error(`No instant named ${name}`);
    return found.time;
  }
  const linear: IAutoMovieMotionClock["linear"] = (
    from: string,
    to: string,
  ): ((t: number) => number) => {
    const a: number = time(from);
    const b: number = time(to);
    return (t: number): number => {
      if (t >= b) return 1;
      if (t <= a) return 0;
      return (t - a) / (b - a);
    };
  };
  return {
    end: duration,
    instants: sorted,
    time,
    linear,
    ratio: linear,
    envelope: (
      rise: readonly [string, string],
      fall: readonly [string, string],
    ): ((t: number) => number) => {
      const up = linear(...rise);
      const down = linear(...fall);
      return (t: number): number => up(t) - down(t);
    },
    events: (): IAutoMovieMotionEvent[] =>
      sorted.map(
        (instant: IAutoMovieMotionClockInstant): IAutoMovieMotionEvent => ({
          name: instant.name,
          time: instant.time,
        }),
      ),
  };
}
