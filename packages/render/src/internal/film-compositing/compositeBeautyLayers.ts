import type { IAutoMovieFilmColorLayer } from "@automovie/interface";

import type { AutoMovieRenderTransitionDisplays } from "../../scene/animation/AutoMovieRenderTransitionDisplays";
import type { IDrawBeauty } from "./IDrawBeauty";
import { compositeTransitionDisplays } from "./compositeTransitionDisplays";

/** Composite the held layers of a transition and any plain colour onto the canvas. */
export function compositeBeautyLayers(
  beauty: IDrawBeauty,
  layers: readonly (AutoMovieRenderTransitionDisplays.IHeldLayer | IAutoMovieFilmColorLayer)[],
  transparent: boolean,
): void {
  compositeTransitionDisplays(
    beauty.displays,
    beauty.renderer,
    layers,
    transparent,
  );
}
