import type { IAutoMovieRenderSoftPropFrame } from "@automovie/interface";

import type { IDrawFault } from "../draw-faults/IDrawFault";

/** The surfaces of one second, and what is missing or drawn otherwise. */
export interface ISurfaceFrames {
  readonly frames: readonly IAutoMovieRenderSoftPropFrame[];
  readonly faults: readonly IDrawFault[];
}
