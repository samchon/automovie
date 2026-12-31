import { AutoMovieCompiler } from "@automovie/compiler";
import { afterAll, beforeAll } from "vitest";

import { withStageCompiler } from "./withStageCompiler";
import { stageWork } from "./stageWork";

/**
 * Own one {@link AutoMovieCompiler} session for the enclosing Vitest suite (`beforeAll` through
 * `afterAll`) and bind it via {@link withStageCompiler.enter} so `compileActs`, `drawActs`,
 * `playActs`, `placePerson`, `placeModel`, `placeHorse`, and `placeSitter` reuse its store
 * without keeping any module-level cache outside the suite lifecycle.
 */
export function useStageCompiler(props: AutoMovieCompiler.IProps = {}): { readonly compiler: () => AutoMovieCompiler } {
  let session: AutoMovieCompiler | undefined;
  let leave: (() => void) | undefined;

  beforeAll((): void => {
    stageWork.current()?.mark("suite compiler");
    session = new AutoMovieCompiler(stageWork.options(props));
    leave = withStageCompiler.enter(session);
  });

  afterAll((): void => {
    leave?.();
    leave = undefined;
    session?.close();
    session = undefined;
  });

  return {
    compiler: (): AutoMovieCompiler => {
      if (session === undefined) throw new Error("useStageCompiler() is only active between beforeAll and afterAll");
      return session;
    },
  };
}
