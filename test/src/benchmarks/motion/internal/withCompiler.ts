import type { AutoMovieCompiler } from "@automovie/compiler";
import type * as Compiler from "@automovie/compiler";

import type { IMotionWorkload } from "../IMotionWorkload.ts";

/**
 * Work in one session of the version's compiler and close it afterwards.
 *
 * @param observe Hears the work of the session, when somebody counts it.
 */
export function withCompiler<Value>(
  source: Pick<typeof Compiler, "AutoMovieCompiler">,
  work: (compiler: AutoMovieCompiler) => Value,
  observe: IMotionWorkload.ITrial["observe"],
): Value {
  const compiler: AutoMovieCompiler = new source.AutoMovieCompiler(observe && { observe });
  try {
    return work(compiler);
  } finally {
    compiler.close();
  }
}
