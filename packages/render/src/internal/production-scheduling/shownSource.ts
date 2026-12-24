import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/** Select the exact occurrence, including when both layers play the same shot. */
export function shownSource(
  frame: IAutoMovieCompilerFilm.IFrame,
): IAutoMovieCompilerFilm.ISource | null {
  if (frame.shown === null) return null;
  const source: IAutoMovieCompilerFilm.ISource | undefined =
    frame.sources.find((item) => item.entryId === frame.shown);
  if (source === undefined)
    throw new Error("Missing source for " + frame.shown);
  return source;
}
