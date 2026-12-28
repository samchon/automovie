import { AutoMovieCompiler } from "@automovie/compiler";

import type { IStatelessCompilerFilm } from "./IStatelessCompilerFilm";

const FILM: IStatelessCompilerFilm = Object.freeze(
  AutoMovieCompiler.statelessFilm(),
);

/** Reuse pure stateless film operations without opening a compiler session. */
export function statelessFilm(): IStatelessCompilerFilm {
  return FILM;
}
