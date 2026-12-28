import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieFilmFrameClock } from "@automovie/interface";

const CLOCK: IAutoMovieFilmFrameClock = Object.freeze(
  AutoMovieCompiler.statelessFilm().clock,
);

/** Read the film frame clock without opening a compiler session. */
export function statelessFilmClock(): IAutoMovieFilmFrameClock {
  return CLOCK;
}
