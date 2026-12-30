import { AutoMovieCompiler } from "@automovie/compiler";

import type { IStatelessCompilerMotion } from "./IStatelessCompilerMotion";

const MOTION: IStatelessCompilerMotion = Object.freeze(
  AutoMovieCompiler.statelessMotion(),
);

/** Reuse pure stateless motion operations without opening a compiler session. */
export function statelessMotion(): IStatelessCompilerMotion {
  return MOTION;
}
