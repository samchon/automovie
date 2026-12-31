import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";

/** The checked passes of one subject, indexed by id. */
export interface IPreparedRenderPasses {
  /** The subject's own passes that were checked. */
  readonly own: readonly IAutoMovieRenderPass[];

  /** The built-in passes, widened by the subject's, then the subject's others. */
  readonly passes: readonly IAutoMovieRenderPass[];

  /** Each pass's place in `passes`, by id. */
  readonly positions: ReadonlyMap<string, number>;
}
