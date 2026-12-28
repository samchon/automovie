import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieFilmFrameClock } from "@automovie/interface";

/** Read the film frame clock without opening a compiler session. */
export function statelessFilmClock(): IAutoMovieFilmFrameClock {
  return AutoMovieCompiler.statelessFilm().clock;
}
