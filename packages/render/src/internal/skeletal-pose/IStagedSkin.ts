import type { IAutoMovieRenderBodyMotion } from "../../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderSkinWorkers } from "../../scene/mesh/IAutoMovieRenderSkinWorkers";
import type { IStagedPose } from "./IStagedPose";
import type { IStagedSkinPlayer } from "./IStagedSkinPlayer";

/** The contacts and correctives of the skins of one body. */
export interface IStagedSkin {
  /** Solve and draw them for a pose. */
  readonly draw: (posed: IStagedPose) => void;

  /** Solve what a motion needs before it plays. Without workers it is done when this returns. */
  readonly prepare: (
    motion: IAutoMovieRenderBodyMotion,
    workers?: IAutoMovieRenderSkinWorkers,
  ) => IStagedSkinPlayer;
}
