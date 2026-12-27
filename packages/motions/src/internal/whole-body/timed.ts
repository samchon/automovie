import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";

/** Positions with the time that an author states for some of them by their names, and with their own for the others. */
export function timed<
  Duration extends AutoMovieMotionWhen,
  Position extends { readonly name: string; readonly arrives: Duration },
>(
  positions: readonly Position[],
  seconds: timed.ISeconds<Duration> = {},
): readonly (Omit<Position, "arrives"> & { readonly arrives: Duration })[] {
  return positions.map((position) => ({
    ...position,
    arrives: seconds[position.name] ?? position.arrives,
  }));
}
export namespace timed {
  /** Time since the position before, by the exact name of a position. */
  export type ISeconds<Duration extends AutoMovieMotionWhen = number> = Readonly<Record<string, Duration>>;
}
