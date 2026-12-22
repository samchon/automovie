import type { IStatelessCompilerModel } from "./IStatelessCompilerModel";
import { statelessCompiler } from "./statelessCompiler";

/** Reuse pure stateless model operations without per-call compiler setup. */
export function statelessModel(): IStatelessCompilerModel {
  return statelessCompiler().model;
}
