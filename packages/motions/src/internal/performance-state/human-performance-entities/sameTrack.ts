import type { IAutoMovieScheduleCue } from "@automovie/interface";

/** Whether two ordered cue tracks give the same names at the same seconds. */
export function sameTrack(
  a: readonly IAutoMovieScheduleCue[],
  b: readonly IAutoMovieScheduleCue[],
): boolean {
  return (
    a.length === b.length &&
    a.every(
      (cue: IAutoMovieScheduleCue, i: number): boolean =>
        cue.name === b[i]!.name && cue.time === b[i]!.time,
    )
  );
}
