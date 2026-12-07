import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { prepareMotionTrailRoute } from "../draw-session/prepareMotionTrailRoute";

/**
 * A baked path walk and its route evidence, prepared once.
 */
export interface IRoutedFilmWalk {
  /** The walk. */
  readonly walk: IAutoMovieRenderFilmProduction.IPathWalk;

  /** The walk's prepared route and paces. */
  readonly evidence: ReturnType<typeof prepareMotionTrailRoute>;
}
