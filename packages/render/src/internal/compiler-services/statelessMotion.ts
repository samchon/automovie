import type { IStatelessCompilerMotion } from "./IStatelessCompilerMotion";
import { statelessCompiler } from "./statelessCompiler";

/** Reuse pure stateless motion operations without per-call compiler setup. */
export function statelessMotion(): IStatelessCompilerMotion {
  return statelessCompiler().motion;
}
