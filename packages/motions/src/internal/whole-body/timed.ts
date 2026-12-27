import type { IAutoMovieNumberSum } from "@automovie/interface";

/** Positions with the seconds that an author states for some of them, and with their own for the others. */
export function timed<Position extends { readonly name: string; readonly arrives: number | IAutoMovieNumberSum }>(
  positions: readonly Position[],
  seconds: timed.ISeconds = {},
): readonly Position[] {
  // The number of a repetition is the end of a name.
  return positions.map((position) => ({
    ...position,
    arrives: seconds[position.name] ?? seconds[position.name.replace(/\d+(x\d+)?$/, "")] ?? position.arrives,
  }));
}
export namespace timed {
  /** Seconds since the position before, by the name of a position, or by the name without its number for all repetitions. */
  export type ISeconds = Readonly<Record<string, number>>;
}
