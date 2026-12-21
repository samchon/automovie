import type { IAutoMovieCompilerModel } from "@automovie/interface";

/** Pure stateless model queries available to Render without declaration state. */
export type IStatelessCompilerModel = Pick<
  IAutoMovieCompilerModel,
  "prepareSkinContact"
>;
