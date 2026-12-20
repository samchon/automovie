import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerInspection } from "@automovie/interface";

/** Keep the compiler alive through the complete observation of a placed surface. */
export function inspectPlacement<T>(read: (inspection: IAutoMovieCompilerInspection) => T): T {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return read(compiler.motion.inspection);
  } finally {
    compiler.close();
  }
}
