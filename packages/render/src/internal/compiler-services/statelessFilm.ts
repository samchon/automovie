import { AutoMovieFilmOperations } from "@automovie/film";

import type { IStatelessCompilerFilm } from "./IStatelessCompilerFilm";

const FILM: IStatelessCompilerFilm = AutoMovieFilmOperations.stateless();

/** Reuse pure stateless film operations without opening a compiler session. */
export function statelessFilm(): IStatelessCompilerFilm {
  return FILM;
}
