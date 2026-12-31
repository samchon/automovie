import type * as Compiler from "@automovie/compiler";
import { types } from "node:util";

import type { IMotionWorkload } from "../IMotionWorkload.ts";

/**
 * Work in one session of the version's compiler and close it afterwards.
 *
 * @param observe Hears the work of the session, when somebody counts it.
 */
export function withCompiler<Value>(
  source: Pick<typeof Compiler, "AutoMovieCompiler">,
  work: (compiler: Compiler.AutoMovieCompiler) => Value,
  observe: IMotionWorkload.ITrial["observe"],
): Value {
  const compiler: Compiler.AutoMovieCompiler = new source.AutoMovieCompiler({
    brands: types,
    ...(observe && { observe }),
  });
  try {
    return work(compiler);
  } finally {
    compiler.close();
  }
}
