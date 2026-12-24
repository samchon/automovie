import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";

import type { IAutoMovieRenderSkinWorkers } from "../../scene/mesh/IAutoMovieRenderSkinWorkers";
import type { ISkinKeyLanes } from "./ISkinKeyLanes";

/** What `AutoMovieRenderSkinWorkers.open` gives a caller, with the part that a motion's preparation uses. */
export interface ISkinKeyWorkers extends IAutoMovieRenderSkinWorkers {
  /** Send a skin to the threads. */
  readonly bind: (source: AutoMovieGeometrySkinKeys.ISource) => ISkinKeyLanes;
}
