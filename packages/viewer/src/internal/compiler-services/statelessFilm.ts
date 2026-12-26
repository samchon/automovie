import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerFilm } from "@automovie/interface";

let shared: AutoMovieCompiler | undefined;

/**
 * The film clock of one session that keeps nothing.
 *
 * Its sums read only their arguments, so every clock and every sound of the
 * page asks the same session instead of opening one for each question.
 */
export function statelessFilm(): Pick<
  IAutoMovieCompilerFilm,
  "playback" | "audioStarts" | "clock"
> {
  return (shared ??= new AutoMovieCompiler({ capacity: 0 })).film;
}
