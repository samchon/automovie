import { AutoMovieCompiler } from "@automovie/compiler";

/**
 * Create a zero-capacity compiler session for pure stateless operations that
 * never read or mutate declarations or retain memos.
 */
export function statelessCompiler(): AutoMovieCompiler {
  return new AutoMovieCompiler({ capacity: 0 });
}
