import type { IAutoMovieFilmFrameClock } from "@automovie/interface";

import { statelessFilm } from "./statelessFilm";

const CLOCK: IAutoMovieFilmFrameClock = statelessFilm().clock;

/** Read the film frame clock without opening a compiler session. */
export function statelessFilmClock(): IAutoMovieFilmFrameClock {
  return CLOCK;
}
