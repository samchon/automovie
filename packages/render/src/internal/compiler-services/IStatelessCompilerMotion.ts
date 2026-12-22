import type { IAutoMovieCompilerMotion } from "@automovie/interface";

/** Pure stateless motion operations that never read or mutate compiler declarations. */
export interface IStatelessCompilerMotion {
  readonly author: Pick<IAutoMovieCompilerMotion["author"], "expression" | "visemes">;
  readonly query: Pick<IAutoMovieCompilerMotion["query"], "prepareRig" | "preparePlayback" | "prepareScene">;
  readonly audit: Pick<IAutoMovieCompilerMotion["audit"], "inspection">;
  readonly physics: Pick<IAutoMovieCompilerMotion["physics"], "effect" | "effects" | "water" | "sliceGarments">;
}
