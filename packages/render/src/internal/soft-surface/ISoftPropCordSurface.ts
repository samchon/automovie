import type { IAutoMovieSoftBodySurface } from "@automovie/interface";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { ISoftPropCordTopology } from "./ISoftPropCordTopology";

/** The drawable tube, its reusable topology and the points it follows. */
export interface ISoftPropCordSurface {
  readonly surface: IAutoMovieSoftBodySurface;
  readonly topology: ISoftPropCordTopology;
  readonly source: AutoMovieRenderCollisionSource.ICapsules;
}
