import type { IStatelessCompilerFilm } from "./IStatelessCompilerFilm";
import { statelessCompiler } from "./statelessCompiler";

/** Reuse pure stateless film operations without per-call compiler setup. */
export function statelessFilm(): IStatelessCompilerFilm {
  return statelessCompiler().film;
}
