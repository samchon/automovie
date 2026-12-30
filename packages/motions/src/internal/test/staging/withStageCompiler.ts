import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";

import { stageWork } from "./stageWork";

interface IStageCompilerEntry {
  readonly compiler: AutoMovieCompiler;
}

const stack: IStageCompilerEntry[] = [];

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
  /** Compare the observed values before the replay's independent compiler closes. */
  export function replay<T>(seed: number, measure: (seed: number) => T): T {
    const first = measure(seed);
    fresh(() => assert.deepEqual(measure(seed), first, `seed ${seed} must repeat in a fresh session`));
    return first;
  }

  /** Repeat a solve independently of any results held by the enclosing compiler. */
  export function fresh<T>(run: () => T): T {
    stageWork.current()?.mark("fresh compiler");
    const session = new AutoMovieCompiler(stageWork.options());
    try {
      return withStageCompiler(session, run);
    } finally {
      session.close();
    }
  }

  /** The active suite-owned compiler session, if any. */
  export function current(): AutoMovieCompiler | undefined {
    return stack.at(-1)?.compiler;
  }

  /**
   * Bind an owned compiler session until the returned release callback runs (for example across
   * a Vitest `beforeAll` / `afterAll` lifecycle). Handles both LIFO and non-LIFO release without
   * ever restoring an already-released session.
   */
  export function enter(compiler: AutoMovieCompiler): () => void {
    const entry: IStageCompilerEntry = { compiler };
    stack.push(entry);
    return (): void => {
      const index: number = stack.lastIndexOf(entry);
      if (index >= 0) stack.splice(index, 1);
    };
  }
}
