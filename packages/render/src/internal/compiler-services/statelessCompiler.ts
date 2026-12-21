import { AutoMovieCompiler } from "@automovie/compiler";

let shared: AutoMovieCompiler | undefined;

/**
 * Lazily provide one zero-capacity compiler session for pure stateless
 * operations that never read or mutate declarations or retain memos.
 */
export function statelessCompiler(): AutoMovieCompiler {
  return (shared ??= new AutoMovieCompiler({ capacity: 0 }));
}
