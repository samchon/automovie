import type { AutoMovieCompiler } from "@automovie/compiler";
import type * as Compiler from "@automovie/compiler";

/** Work in one session of the version's compiler and close it afterwards. */
export function withCompiler<Value>(
  source: Pick<typeof Compiler, "AutoMovieCompiler">,
  work: (compiler: AutoMovieCompiler) => Value,
): Value {
  const compiler: AutoMovieCompiler = new source.AutoMovieCompiler();
  try {
    return work(compiler);
  } finally {
    compiler.close();
  }
}
