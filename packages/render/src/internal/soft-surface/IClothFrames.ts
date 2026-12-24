import type { IAutoMovieRenderSoftPropFrame } from "@automovie/interface";

import type { IDrawFault } from "../draw-faults/IDrawFault";

/** The garments of one second, and what is missing or drawn otherwise. */
export interface IClothFrames {
  readonly frames: readonly IAutoMovieRenderSoftPropFrame[];
  readonly faults: readonly IDrawFault[];
}
