import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

/**
 * Every second of a staged motion at which the law of a movement can change: the knots
 * of its curves in every pass, the ends of what places a body, when it comes and goes, the
 * ends of every relation and the declared moments. Both ends of the interval are among them.
 *
 * All curves count, not only those of one body, because a held body moves with its
 * holder.
 */
export function stagedSeconds(
  motion: IAutoMovieStagedMotion,
  { start, end }: IAutoMovieMotionInterval,
): readonly number[] {
  const seconds: Set<number> = new Set([start, end]);
  function add(second: number): void {
    if (second > start && second < end) seconds.add(second);
  }
  for (const { times, repeats } of motion.curves) {
    const length: number = times.at(-1)! - times[0]!;
    for (let pass: number = 0; pass < (repeats?.count ??
      1); ++pass)
      for (
      const time of
      times
    )
      add(time + pass * length);
  }
  for (const { second } of motion.instants) if (second !== null) add(second);
  for (const { interval } of motion.relations) {
    add(interval.start);
    add(interval.end);
  }
  for (const { exists, placements } of motion.bodies)
    for (
      const interval of
      [...exists, ...placements.map((
      placement,
    ): IAutoMovieMotionInterval => placement.interval)]
    ) {
      add(interval.start);
      add(interval.end);
    }
  return [...seconds].sort((a, b): number => a - b);
}
