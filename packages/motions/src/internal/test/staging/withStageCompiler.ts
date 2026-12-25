import type { AutoMovieCompiler } from "@automovie/compiler";

let active: AutoMovieCompiler | undefined;

/**
 * Run staging test helpers under an owned {@link AutoMovieCompiler} session so nested calls to
 * `placePerson`, `placeModel`, `placeHorse`, `placeSitter`, and `compileActs` reuse that session's
 * store without keeping any module-level result cache outside the session lifecycle.
 */
export function withStageCompiler<T>(compiler: AutoMovieCompiler, run: () => T): T {
  const leave: () => void = withStageCompiler.enter(compiler);
  try {
    return run();
  } finally {
    leave();
  }
}
export namespace withStageCompiler {
  /** The active suite-owned compiler session, if any. */
  export function current(): AutoMovieCompiler | undefined {
    return active;
  }

  /**
   * Bind an owned compiler session until the returned release callback runs (for example across
   * a Vitest `beforeAll` / `afterAll` lifecycle), restoring the prior scope on release.
   */
  export function enter(compiler: AutoMovieCompiler): () => void {
    const previous: AutoMovieCompiler | undefined = active;
    let released: boolean = false;
    active = compiler;
    return (): void => {
      if (released) return;
      released = true;
      if (active === compiler) active = previous;
    };
  }
}
