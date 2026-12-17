import type {
  IAutoMovieGarmentLayer,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";

import { garmentCapture } from "../internal/soft-surface/garmentCapture";

/** Supply the same world-space layers to film softPropsAt and preview. */
export namespace AutoMovieRenderGarment {
  /** Require a complete history for each visible layer at every requested second. */
  export function prepare(
    layers: readonly IAutoMovieGarmentLayer[],
  ): (
    t: number,
  ) => readonly IAutoMovieRenderSoftPropFrame[] {
    return garmentCapture(layers);
  }
}
