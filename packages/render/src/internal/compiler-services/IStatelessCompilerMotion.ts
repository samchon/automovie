import type { IAutoMovieCompilerMotion } from "@automovie/interface";

/** Pure stateless motion operations that never read or mutate compiler declarations. */
export type IStatelessCompilerMotion = Pick<
  IAutoMovieCompilerMotion,
  | "prepareRig"
  | "preparePlayback"
  | "prepareScene"
  | "expression"
  | "visemes"
  | "effect"
  | "effects"
  | "water"
  | "inspection"
>;
