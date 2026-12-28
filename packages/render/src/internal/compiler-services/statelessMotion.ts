import { AutoMovieCompiler } from "@automovie/compiler";

import type { IStatelessCompilerMotion } from "./IStatelessCompilerMotion";

/** Reuse pure stateless motion operations without opening a compiler session. */
export function statelessMotion(): IStatelessCompilerMotion {
  return AutoMovieCompiler.statelessMotion();
}
