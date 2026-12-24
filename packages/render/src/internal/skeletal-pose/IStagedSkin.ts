import type { IAutoMovieRenderBodyMotion } from "../../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderSkinWorkers } from "../../scene/mesh/IAutoMovieRenderSkinWorkers";
import type { IStagedSkinPlayer } from "./IStagedSkinPlayer";

/** The contacts and correctives of the skins of one body. */
export interface IStagedSkin {
  /** Solve and draw them for the values of all coordinates. */
  readonly draw: (values: Float64Array) => void;

  /** Solve what a motion needs before it plays. Without workers it is done when this returns. */
  readonly prepare: (
    motion: IAutoMovieRenderBodyMotion,
    workers?: IAutoMovieRenderSkinWorkers,
  ) => IStagedSkinPlayer;
}
