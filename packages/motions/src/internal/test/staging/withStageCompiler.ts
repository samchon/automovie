import type { AutoMovieCompiler } from "@automovie/compiler";

let active: AutoMovieCompiler | undefined;

/**
 * Run staging test helpers under an owned {@link AutoMovieCompiler} session so nested calls to
 * `placePerson`, `placeModel`, and `compileActs` reuse that session's store without keeping any
 * module-level result cache outside the session lifecycle.
 */
export function withStageCompiler<T>(compiler: AutoMovieCompiler, run: () => T): T {
  const previous: AutoMovieCompiler | undefined = active;
  active = compiler;
  try {
    return run();
  } finally {
    active = previous;
  }
}
export namespace withStageCompiler {
  /** The active suite-owned compiler session, if any. */
  export function current(): AutoMovieCompiler | undefined {
    return active;
  }
}
